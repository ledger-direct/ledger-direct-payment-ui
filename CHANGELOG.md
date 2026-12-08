# 0.6.1

- The QR code of an expired request is blurred when the server drew it as well (an `img` in `[data-ld-qr]`), not
  only the script's `svg`; the notice above it stays sharp.
- `ws` 8.23.1 in the lock file (GHSA-37g9-w4hg-h9qr). The built files do not contain it.

# 0.6.0

- **WalletConnect shows its connection code.** XRPL Connect's WalletConnect adapter opens WalletConnect's
  dialog only when asked and otherwise hands the connection URI to a callback; the page did neither, so a click
  on WalletConnect waited with nothing to scan. The dialog now opens on every device, in the page's colour
  scheme. Paid by hand with Joey Wallet's phone app over WalletConnect on the XRPL testnet, validated.
- **WalletConnect has its own button,** `[data-ld-wallet-connect]`, above "pay with a browser wallet" and on
  every width: it connects a wallet app, usually on a phone, so where the template renders that button it is
  no longer in the browser-wallet list. A template without the button keeps it in the list.
- **The wallet app sees the shop.** WalletConnect tells the wallet who is asking: `data-ld-shop-name` and
  `data-ld-shop-icon` on the root when the platform renders them, else the host name and `/favicon.ico`.
  Before, the wallet showed the host name and a default icon.
- **Address and tag as QR codes of their own.** `[data-ld-qr-show="account|tag"]` next to a copy button opens a
  dialog (`[data-ld-qr-dialog]`) with that one field as a QR code, for wallets whose scanner fills one field at a
  time — Joey Wallet reads a plain address but no payment request. Both optional.
- **Layout:** the caption under the QR code is centred under it (a general paragraph rule had taken its auto
  margins), the "or" between the alternatives is larger, and the wallet's sentence under the buttons is centred
  with room above.

# 0.5.0

- **Joey Wallet in the wallet list.** Joey's browser extension is offered next to the wallets XRPL Connect
  brings, shown when it is installed. XRPL Connect 1.0.0 has no adapter for it, so the package has one
  (`src/joey.js`) that talks to the provider the extension injects (`window.xrpl.joey`) — no Joey SDK, no new
  dependency. It connects on the page's network and checks it again before signing: a wallet on another
  network than the order pays nothing. Joey knows no Xahau, and the wallet list is XRPL-only anyway.
  A connection holds while Joey grants the site access, offers the connected account and stays on the
  connected network; when Joey ends it (access revoked, account gone, network switched) the page forgets it and
  the next click asks Joey again. The provider calls it makes were tried by hand against the extension on the
  XRPL testnet, XRP and RLUSD, both settled.
- **A wallet error stands out.** A wallet message that reports a problem — another network, a wallet that does
  not respond, a failed payment — read like a continuation of the hint above it, in the same small grey type;
  in a manual test it went unseen. `wallets.js` now marks it (`data-ld-wallet-error` on the message element)
  and the stylesheet shows it as a warning box. No template changes: the attribute is set by the module.

`dist/payment-page.js` and `dist/payment-page.css` change; `dist/wallets.js` is byte-identical.

# 0.4.2

- **The page leaves once.** The button on the success view and the countdown both went to the
  shop's return URL, and a click did not stop the countdown; a wallet reporting its transaction
  after `settled` started the countdown again. Shopware's return URL invalidates its payment token
  on the first request, so the second navigation, which overtook the first, ended on an error page
  (`CHECKOUT__PAYMENT_TOKEN_INVALIDATED`) instead of the order confirmation. The order itself was
  paid. Now every way out — the countdown, the button, a `redirect` for an order that stopped
  waiting — navigates at most once, and nothing is polled or applied after that.

`dist/payment-page.css` and `dist/wallets.js` are byte-identical; the change is in
`dist/payment-page.js`.

# 0.4.1

Three fixes from a review of 0.4.0; all three were in the package since 0.1.0 and affect every
plugin that takes the payment page from it:

- **The shortfall can be paid by wallet.** Every poll in the `partial` state fired `ld:amount`,
  even with an unchanged shortfall; the wallet module took each as stale drops, so within eight
  seconds of every reload the next wallet click only reloaded again. `ld:amount` now fires only
  when the amount to send changes. A token payment no longer reloads at all after a partial
  payment: its value is read from the displayed amount, which the page keeps current.
- **A wallet payment checks the page again once the wallet is connected.** Loading the library and
  confirming the connection can take minutes. A partial payment arriving meanwhile left the XRP
  transaction with the drops from page load (the customer overpaid); now the page reloads first,
  as it does on the click. A page that turned `settled` or `expired` meanwhile signs nothing.
- **An overtaken status answer is dropped.** A background poll and a check could be in flight
  together; an older answer arriving last turned the amount, the QR code or a settled page back.

`dist/payment-page.css` and `dist/wallets.js` (the wallet library alone) are byte-identical; the
changes are in `dist/payment-page.js`, which carries the page and the wallet module.

# 0.4.0

The wallet library is the stable release:

- xrpl-connect 1.0.0 instead of the release candidate 1.0.0-rc.2, with xrpl 5.3.0 (xrpl-connect
  1.0.0-rc.2 accepted only xrpl 3 or 4). Among the library's changes: the Xaman adapter submits to
  the ledger under its own control and validates the resolved payload more strictly, wallet
  availability checks time out instead of hanging, and a MetaMask Snap adapter is new. The page's
  calls (`WalletManager`, `connect`, `disconnect`, `signAndSubmit`, `getAvailableWallets`, the
  adapter classes) are unchanged.
- The runtime dependencies no longer include node-forge (it came with @crossmarkio/typings, which
  xrpl-connect 1.0.0 no longer needs); `npm audit` reports nothing.
- Built with esbuild 0.28. `dist/payment-page.js` and `dist/payment-page.css` are byte-identical;
  `dist/wallets.js` grows from 1.65 MB to 1.79 MB.

The plugins take 0.4.0 with their next release, after a browser test with the wallets.

# 0.3.1

The classic build works on a page that has RequireJS, which every Magento page has:

- RequireJS makes `define` a global function with `define.amd`. The UMD wrappers of bundled
  dependencies (cross-fetch inside the Xaman SDK, qrcode-generator) test for exactly that and, on
  such a page, registered with RequireJS instead of exporting to CommonJS — the bundle saw an empty
  module and the wallet library failed with `default is not a function` the moment the customer
  opened the wallet list; the page reported "no browser wallet found" with Crossmark and GemWallet
  installed. Both bundles are now built with the `define` identifier replaced, so every wrapper
  takes its CommonJS branch on any page. Nothing is declared in the page's global scope.
- Test: neither dist file tests for `define` or reads `define.amd`; the classic bundle declares no
  global `require` or `define`.

No change for a bundler build (Shopware's webpack does not use `dist/`).

# 0.3.0

The poll can carry the platform's own headers, which a headless front end needs:

- `startPaymentPage(root, { headers })` sends them with every poll on top of the fixed `Accept` and
  `X-Requested-With`; the fixed two are never overridden. For the classic build the root takes
  `data-ld-poll-headers`, a JSON object; an unreadable value counts as none.
- The case: Shopware's Store API resolves the sales channel from `sw-access-key`, which the storefront route never
  needed. The key is public in every shipped headless bundle, so the page may carry it.
- `credentials: 'same-origin'` stays: access to the order is the secret in the poll URL, not a cookie.
- Test: a poll carries the option's and the attribute's headers, and the fixed ones win.

No behaviour changes for a page without the option or the attribute. `dist/` rebuilt.

# 0.2.0

The contract learns which chain the page is for, so the same page serves Stellar (core 0.10.0):

- `data-ld-chain` on the root: `XRPL` or `STELLAR`; absent means `XRPL`, so every existing template keeps its
  behaviour.
- The browser-wallet section is XRPL's. `wallets.js` wires nothing on another chain and hides the section;
  `payment-page.js` keeps it hidden across state changes. Stellar wallets are a later module, not this one.
- Documented: `[data-ld-tag]` is the order identifier as shown — destination tag on XRPL, memo id on Stellar — the one
  slot the end-to-end harness reads on both chains; `data-ld-amount-drops`, `data-ld-currency` and `data-ld-issuer`
  are XRPL-only and read by `wallets.js` alone; `data-ld-payment-uri` may carry a SEP-0007 request, `qr.js` renders
  whatever it is given.
- Test: the wallet module stays out on a Stellar page and starts on an XRPL one or without the attribute.

No behaviour changes for an XRPL page. `dist/` rebuilt.

# 0.1.1

- Relative imports in `src/payment-page.js` name their file extension (`./qr.js`, `./wallets.js`). The
  package is `"type": "module"`, so a bundler that follows the ESM rules — Shopware's webpack does —
  refused the extension-less form. `dist/` is unchanged in behaviour.

# 0.1.0

First release, lifted from the Shopware plugin 1.4.0 (`src/Resources/app/storefront/src/payment-ui/`)
unchanged in behaviour:

- `payment-page.js`: the five payment states, countdown, polling, copy buttons, success view
- `qr.js`: the QR code from the server's payment request, rewritten on a partial payment
- `wallets.js`: browser wallets over XRPL Connect 1.0.0-rc.2 — Crossmark, GemWallet, MetaMask Snap, Ledger,
  Otsu, Xyra, and Xaman / WalletConnect with a merchant identifier; connection reuse, network check, errors by
  category
- `payment-page.css`: the design, one accent colour, dark mode by `prefers-color-scheme`

New for the package:

- `startWallets(root, { loadLibrary })` takes the wallet-library loader from outside; the bundler default is
  `import('xrpl-connect')`, the classic build imports the URL in `data-ld-wallets-src`
- `dist/`: `payment-page.js` (classic script), `wallets.js` (ES module with xrpl-connect and xrpl),
  `payment-page.css`
- Contract additions: `data-ld-amount-requested` and `data-ld-wallets-src` on the root; `data-value` on
  `[data-ld-account]` and `[data-ld-tag]`
- Tests for the boundary (no shop system in `src/`) and the contract's coverage; a fixture for all states
