import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { fr } from '../../src/i18n/fr.ts';

const SAVE_KEY = 'cybersecurity_tycoon.save';
const v1Save = JSON.parse(readFileSync(new URL('../fixtures/save-v1-etape1.json', import.meta.url), 'utf-8'));

/**
 * Partie de départ : 3 Pare-feu (les attaques sont donc actives) et 60 000 mini-canards
 * gagnés dans la partie (la Boulangerie est disponible).
 */
async function seed(page: Page, random?: number) {
  const save = JSON.stringify({ ...v1Save, savedAt: Date.now(), settings: { reduceEffects: false, buyMode: 'x1' } });
  await page.addInitScript(
    ([key, value, fixedRandom]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, value);
        sessionStorage.setItem('seeded', '1');
      }
      // Hasard contrôlé par le test tant que window.__random est défini.
      (window as unknown as { __random?: number }).__random = fixedRandom ?? undefined;
      const original = Math.random.bind(Math);
      Math.random = () => {
        const fixed = (window as unknown as { __random?: number }).__random;
        return fixed === undefined ? original() : fixed;
      };
    },
    [SAVE_KEY, save, random ?? null] as const,
  );
}

/**
 * Le temps du jeu est arrêté ; on le fait avancer par pas de 5 secondes, puis de quelques
 * images. Un saut plus long d'un seul coup serait vu par le jeu comme une mise en veille
 * de l'appareil (une absence), et les événements ne progresseraient pas.
 */
async function forward(page: Page, seconds: number) {
  let remaining = Math.round(seconds * 1000);
  while (remaining > 0) {
    const step = Math.min(remaining, 5000);
    await page.clock.fastForward(step);
    remaining -= step;
  }
  await page.clock.runFor(100);
}

/** Active un bouton : au clavier sur PC, au doigt sur téléphone. */
async function activate(target: Locator, mode: 'clavier' | 'doigt') {
  if (mode === 'clavier') {
    await target.focus();
    await target.page().keyboard.press('Enter');
  } else {
    await target.tap();
  }
}

/**
 * Avec un hasard fixé à r : canard doré à 180 + 180 r s, attaque à 90 + 90 r s (comptés
 * depuis le début de la partie, environ 1 s avant l'arrêt du temps).
 * Après chaque événement, le suivant attend une pause de 5 s.
 */
async function startGame(page: Page, random: number) {
  await seed(page, random);
  await page.clock.install({ time: new Date('2026-12-16T10:00:00') });
  await page.goto('./');
  await page.clock.pauseAt(new Date('2026-12-16T10:00:01'));
  await page.clock.runFor(100);
}

/** Fait apparaître l'attaque attendue (avant le premier canard doré), puis lance le mini-jeu. */
async function reachAttack(page: Page, random: number, name: string, mode: 'clavier' | 'doigt') {
  const attack = 90 + 90 * random;
  await forward(page, attack + 1);
  await expect(page.locator('.golden-duck')).toBeHidden();
  const warning = page.getByRole('alert').filter({ hasText: 'Cyberattaque' });
  await expect(warning).toContainText(name);
  // Le mini-jeu lui-même utilise un vrai hasard.
  await page.evaluate(() => delete (window as unknown as { __random?: number }).__random);
  await activate(warning.getByRole('button', { name: 'Se défendre' }), mode);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  return dialog;
}

const modeOf = (project: string) => (project === 'pc' ? 'clavier' : 'doigt') as 'clavier' | 'doigt';

test('canard doré : il traverse l’écran, s’attrape, et multiplie les gains', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0);
  const golden = page.locator('.golden-duck');
  await expect(golden).toBeHidden();
  await forward(page, 178);
  await expect(golden).toBeHidden();
  await forward(page, 3);
  await expect(golden).toBeVisible();
  // Il entre par la gauche de l'écran : quelques secondes plus tard, il est en pleine traversée.
  await forward(page, 3);
  await expect(golden).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('1-canard-dore.png') });
  const rateBefore = await page.locator('.rate').textContent();
  await activate(page.getByRole('button', { name: /Attraper le canard doré/ }), mode);
  await expect(golden).toBeHidden();
  const chip = page.locator('.effect-golden');
  await expect(chip).toBeVisible();
  await expect(chip).toContainText('Gains ×5');
  await expect(page.locator('.rate')).not.toHaveText(rateBefore ?? '');
  // Premier canard doré attrapé : le succès « Coin-coin doré » donne +1 % de production.
  await expect(page.getByText('Succès débloqué : Coin-coin doré')).toBeVisible();
  // L'effet dure 30 secondes. Ensuite, la production revient à son niveau d'avant, succès en plus.
  await forward(page, 31);
  await expect(chip).toBeHidden();
  const rate = async () => Number((await page.locator('.rate').textContent())?.replace(/[^\d,]/g, '').replace(',', '.'));
  const before = Number(rateBefore?.replace(/[^\d,]/g, '').replace(',', '.'));
  const after = await rate();
  expect(after).toBeGreaterThan(before);
  // Au plus +1 %, à l'arrondi de l'affichage près (0,1).
  expect(after).toBeLessThanOrEqual(before * 1.01 + 0.1);
});

test('canard doré ignoré : il repart au bout de 12 secondes', async ({ page }) => {
  await startGame(page, 0);
  await forward(page, 181);
  await expect(page.locator('.golden-duck')).toBeVisible();
  await forward(page, 13);
  await expect(page.locator('.golden-duck')).toBeHidden();
  await expect(page.locator('.effect-golden')).toBeHidden();
});

test('phishing : repérer le message frauduleux', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0);
  const dialog = await reachAttack(page, 0, 'Phishing', mode);
  await page.screenshot({ path: testInfo.outputPath('2-phishing.png') });
  // Retrouve le scénario affiché et son message frauduleux.
  const subjects = await dialog.locator('.phishing-subject').allTextContents();
  const scenario = fr.phishingScenarios.find((s) => s.messages.every((m) => subjects.includes(m.subject)));
  const fraud = scenario?.messages[scenario.fraud];
  expect(fraud).toBeDefined();
  const moneyBefore = await page.locator('.money-value').textContent();
  await activate(dialog.locator('button.phishing-message').filter({ hasText: fraud?.subject ?? '' }), mode);
  await expect(dialog).toContainText('Attaque repoussée !');
  await expect(dialog).toContainText('L’indice');
  await expect(dialog).toHaveAttribute('data-outcome', 'success');
  await page.screenshot({ path: testInfo.outputPath('3-phishing-resultat.png') });
  await activate(dialog.getByRole('button', { name: 'Continuer' }), mode);
  await expect(dialog).toBeHidden();
  await expect(page.locator('.money-value')).not.toHaveText(moneyBefore ?? '');
});

test('DDoS : toucher 15 robots', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0.3);
  const dialog = await reachAttack(page, 0.3, 'DDoS', mode);
  await page.screenshot({ path: testInfo.outputPath('4-ddos.png') });
  for (let i = 0; i < 15; i++) {
    if (mode === 'clavier') {
      // Le focus passe tout seul au robot suivant : Entrée suffit.
      await page.keyboard.press('Enter');
    } else {
      await dialog.locator('.ddos-cell[data-bot="true"]').first().tap();
    }
    if (i < 14) await expect(dialog.locator('.minigame-progress')).toHaveText(`${i + 1} / 15 robots bloqués`);
  }
  await expect(dialog).toHaveAttribute('data-outcome', 'success');
  await activate(dialog.getByRole('button', { name: 'Continuer' }), mode);
  await expect(dialog).toBeHidden();
});

test('DDoS : le temps écoulé fait échouer, sans rien perdre', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0.3);
  const dialog = await reachAttack(page, 0.3, 'DDoS', mode);
  const money = await page.locator('.money-value').textContent();
  await page.clock.runFor(10_500);
  await expect(dialog).toHaveAttribute('data-outcome', 'failure');
  await expect(dialog).toContainText('Tu ne perds ni mini-canards ni défenses');
  await activate(dialog.getByRole('button', { name: 'Continuer' }), mode);
  await expect(page.locator('.effect-penalty')).toContainText('−50 %');
  // Le compteur ne descend jamais.
  const parse = (text: string | null) => Number((text ?? '0').replace(/[^\d,]/g, '').replace(',', '.'));
  expect(parse(await page.locator('.money-value').textContent())).toBeGreaterThanOrEqual(parse(money));
});

test('rançongiciel : mémoriser et reproduire la clé', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0.5);
  const dialog = await reachAttack(page, 0.5, 'Rançongiciel', mode);
  const slots = dialog.locator('.ransom-slot');
  await expect(slots).toHaveCount(4);
  const sequence = await slots.evaluateAll((items) => items.map((item) => item.getAttribute('aria-label') ?? ''));
  await page.screenshot({ path: testInfo.outputPath('5-rancongiciel.png') });
  await activate(dialog.getByRole('button', { name: 'Je suis prêt' }), mode);
  await expect(dialog.locator('.ransom-slot.is-filled')).toHaveCount(0);
  for (const name of sequence) await activate(dialog.getByRole('button', { name, exact: true }), mode);
  await expect(dialog).toHaveAttribute('data-outcome', 'success');
  await expect(dialog).toContainText('sauvegardes');
  await activate(dialog.getByRole('button', { name: 'Continuer' }), mode);
  await expect(dialog).toBeHidden();
});

test('force brute : choisir le mot de passe le plus solide à chaque manche', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0.7);
  const dialog = await reachAttack(page, 0.7, 'Force brute', mode);
  await page.screenshot({ path: testInfo.outputPath('8-force-brute.png') });
  for (let round = 1; round <= 3; round++) {
    await expect(dialog).toContainText(`Manche ${round} / 3`);
    const shown = await dialog.locator('button.password-option').allTextContents();
    const data = fr.passwordRounds.find((r) => r.passwords.every((p) => shown.includes(p)));
    expect(data).toBeDefined();
    await activate(dialog.getByRole('button', { name: `Choisir le mot de passe ${data?.passwords[data.strong] ?? ''}`, exact: true }), mode);
  }
  await expect(dialog).toHaveAttribute('data-outcome', 'success');
  await expect(dialog).toContainText('phrase de passe');
  await activate(dialog.getByRole('button', { name: 'Continuer' }), mode);
  await expect(dialog).toBeHidden();
});

test('force brute : un mot de passe faible fait échouer et montre le plus solide', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0.7);
  const dialog = await reachAttack(page, 0.7, 'Force brute', mode);
  const shown = await dialog.locator('button.password-option').allTextContents();
  const data = fr.passwordRounds.find((r) => r.passwords.every((p) => shown.includes(p)));
  const weak = data?.passwords.find((_, i) => i !== data.strong) ?? '';
  await activate(dialog.getByRole('button', { name: `Choisir le mot de passe ${weak}`, exact: true }), mode);
  await expect(dialog).toHaveAttribute('data-outcome', 'failure');
  await expect(dialog.locator('.password-option.is-strong')).toContainText(data?.passwords[data.strong] ?? '');
  await page.screenshot({ path: testInfo.outputPath('9-force-brute-echec.png') });
  await activate(dialog.getByRole('button', { name: 'Continuer' }), mode);
  await expect(page.locator('.effect-penalty')).toContainText('−50 %');
});

test('cheval de Troie : autoriser ce qui est sûr, bloquer ce qui est piégé', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0.9);
  const dialog = await reachAttack(page, 0.9, 'Cheval de Troie', mode);
  await page.screenshot({ path: testInfo.outputPath('10-cheval-de-troie.png') });
  for (let i = 0; i < 5; i++) {
    await expect(dialog).toContainText(`${i} / 5 triés`);
    const label = await dialog.locator('.trojan-card .trojan-label').textContent();
    const item = fr.trojanItems.find((it) => it.label === label);
    expect(item).toBeDefined();
    await activate(dialog.getByRole('button', { name: item?.safe ? 'Autoriser' : 'Bloquer', exact: true }), mode);
  }
  await expect(dialog).toHaveAttribute('data-outcome', 'success');
  await activate(dialog.getByRole('button', { name: 'Continuer' }), mode);
  await expect(dialog).toBeHidden();
});

test('cheval de Troie : laisser entrer un piège fait échouer, avec l’indice', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0.9);
  const dialog = await reachAttack(page, 0.9, 'Cheval de Troie', mode);
  // Tout autoriser : le premier piège fait perdre.
  for (let i = 0; i < 5; i++) {
    if (await dialog.getAttribute('data-outcome')) break;
    await activate(dialog.getByRole('button', { name: 'Autoriser', exact: true }), mode);
  }
  await expect(dialog).toHaveAttribute('data-outcome', 'failure');
  await expect(dialog).toContainText('tu as laissé entrer le piège');
  await expect(dialog.locator('.trojan-card.is-trap')).toContainText('Piégé');
  await page.screenshot({ path: testInfo.outputPath('11-cheval-de-troie-echec.png') });
  await activate(dialog.getByRole('button', { name: 'Continuer' }), mode);
  await expect(page.locator('.effect-penalty')).toContainText('−50 %');
});

test('une attaque ignorée disparaît sans effet, et Échap abandonne un mini-jeu', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await startGame(page, 0);
  // Première attaque vers 90 s, ignorée.
  await forward(page, 91);
  const warning = page.getByRole('alert').filter({ hasText: 'Cyberattaque' });
  await expect(warning).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('7-alerte.png') });
  await forward(page, 31);
  await expect(warning).toBeHidden();
  await expect(page.locator('.effect-penalty')).toBeHidden();

  // Attaque suivante, due à 180 s comme le canard doré : le canard passe d'abord, puis
  // l'attaque arrive 5 s après son départ. Elle est lancée puis abandonnée.
  await forward(page, 58);
  await expect(page.locator('.golden-duck')).toBeVisible();
  await expect(warning).toBeHidden();
  await forward(page, 13);
  await expect(page.locator('.golden-duck')).toBeHidden();
  await forward(page, 8);
  await expect(warning).toBeVisible();
  await activate(warning.getByRole('button', { name: 'Se défendre' }), mode);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('.effect-penalty')).toBeHidden();
});

test('contrat : accepté, puis terminé pendant que le jeu est fermé', async ({ page }, testInfo) => {
  const mode = modeOf(testInfo.project.name);
  await seed(page);
  await page.clock.install();
  await page.goto('./');
  await page.locator('#tab-contracts').click();
  const bakery = page.locator('[data-contract="boulangerie"]');
  const dentist = page.locator('[data-contract="dentiste"]');
  await expect(bakery).toHaveAttribute('data-state', 'available');
  await expect(dentist).toHaveAttribute('data-state', 'locked');
  await expect(dentist).toContainText('500 000');
  await activate(bakery.getByRole('button', { name: /Accepter/ }), mode);
  await expect(bakery).toHaveAttribute('data-state', 'active');
  await expect(bakery).toContainText('En cours');
  await page.screenshot({ path: testInfo.outputPath('6-contrat.png') });

  // Le joueur ferme le jeu (la partie est enregistrée en quittant la page) et revient
  // 2 minutes plus tard (contrat de 1 minute).
  await page.goto('about:blank');
  const closedAt = await page.evaluate(() => Date.now());
  await page.clock.setSystemTime(closedAt + 2 * 60 * 1000);
  await page.goto('./');
  await expect(page.locator('.toasts')).toContainText('Contrat terminé : Boulangerie du coin');
  const welcome = page.getByRole('dialog', { name: 'Bon retour !' });
  await expect(welcome).toBeVisible();
  await welcome.getByRole('button', { name: 'Récupérer' }).click();
  await page.locator('#tab-contracts').click();
  await expect(bakery).toHaveAttribute('data-state', 'available');
  await page.locator('#tab-more').click();
  await expect(page.locator('.stats-row').filter({ hasText: 'Contrats terminés' })).toContainText('1');

  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});
