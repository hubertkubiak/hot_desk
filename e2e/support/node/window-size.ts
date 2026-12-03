/** Okno większe niż viewport testów, inaczej zrzuty i wideo z porażek są przycięte lub zeskalowane. */
export function enlargeHeadlessWindow(on: Cypress.PluginEvents): void {
  on('before:browser:launch', (browser, options) => {
    if (!browser.isHeadless) return options;
    if (browser.family === 'chromium') options.args.push('--window-size=1800,1000');
    if (browser.family === 'firefox') options.args.push('--width=1800', '--height=1000');
    return options;
  });
}
