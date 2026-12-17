# Split Shop by Buck

**Is a second supermarket worth the trip?** Compare a whole shopping list across two shops, including different pack sizes and the cost of travel. The result tells you exactly how many packs to get at each shop.

[Download Split-Shop.html](https://github.com/sabre-coder/buck-split-shop/releases/latest/download/Split-Shop.html) · [View the example](example.png) · [Inspect the maths](src/plan.mjs)

Open the downloaded file in a browser with JavaScript enabled. No installation, accounts, tracking or network access required. A desktop browser works best for editing and printing. Some phone file viewers only preview HTML. There is no live supermarket feed.

**Already have a Pack Check list?** Download the HTML file above, open it and select **Open list**. Choose `split-shop-list.json`. Check the shop order and set the extra travel cost, which starts at zero.

**The first shopping trip is free.** A one-off household licence covers repeat use. Choose 4,200 sats (0.00004200 BTC) on Bitcoin mainnet or 0.0014 ETH on Ethereum mainnet. Wallet network fees are extra. Open **Use & licence** in the file for details. Keep your payment record. There are no activation keys or subscriptions. [Read the licence](LICENSE.md).
[Scan a payment request](#licence-payment-requests).

## Try it in a minute

1. Open the example basket. It costs $52.40 at the Market and $49.00 at the Grocer. Buying the right combination costs $42.10 plus $1.50 for travel. The saving in this fictional example is $5.40.
2. Increase the extra trip to $6.90. At that point there's no saving, so the recommendation becomes one stop at the Grocer.
3. Select **Start fresh** for your own list. Use one unit per row. For a six-pack of 250 mL cartons, enter 1500 mL and the whole pack price.
4. Choose **Save list** for a reusable JSON file or **Print / PDF** for the checklist. **Open list** reloads your inputs next time. Tick marks reset on editing.

**Is the extra stop worth your time?** [Try the free time calculator](https://sabre-coder.github.io/second-stop/). Use $49.00 for the best single shop, $42.10 for both shops before travel and $1.50 for the extra journey. If a second stop adds 20 minutes, the $5.40 saving works out to $16.20 per extra hour. You can set your own target without sharing your list.

![A four-item basket with the best shop and quantities by store](example.png)

## Comparing just two packs?

Use the [free unit price calculator](https://buck-pack-check-au.heroicpeacock128.chatgpt.site)
in your browser. [Try 750 g for $4.50 against 1 kg for $5.80](https://buck-pack-check-au.heroicpeacock128.chatgpt.site/#compare=%7B%22a%22%3A%7B%22unit%22%3A%22g%22%2C%22size%22%3A%22750%22%2C%22price%22%3A%224.50%22%2C%22count%22%3A%221%22%7D%2C%22b%22%3A%7B%22unit%22%3A%22kg%22%2C%22size%22%3A%221%22%2C%22price%22%3A%225.80%22%2C%22count%22%3A%221%22%7D%2C%22target%22%3A%7B%22unit%22%3A%22kg%22%2C%22size%22%3A%221.5%22%7D%7D). The kilo is cheaper
per 100 g, but two smaller packs cost $9.00 for a 1.5 kg target. Split Shop adds
the rest of the basket and travel between two stores.

In Pack Check, keep shop A and shop B in the same order for every comparison.
Save the items you want, choose **Plan a full shop**, then select each item
and enter how much you need. Check for a duplicate if you include both the current
comparison and a saved copy. **Save list file** creates a file on your device.

The separate calculator trial runs through 12 January 2027 in Sydney.
Its [comparison API](https://buck-pack-check-au.heroicpeacock128.chatgpt.site/api)
accepts a single pair of packs. Split Shop works offline independently.

## For shopping assistants

The [Split Shop agent skill](skills/split-shop/SKILL.md) works from a saved list
or a JSON basket of quoted pack sizes and prices. It has the same licence as the
browser version. You can run it directly with Node.js 22 or later.

```sh
node skills/split-shop/scripts/compare.mjs < skills/split-shop/example.json
```

The example returns 4,360 cents including travel, 540 cents saved, and a
690-cent break-even trip cost. Each output line names the shop, pack count,
size and total cost. The script reads standard input and writes the result
to standard output. It cannot fetch prices, order groceries or make payments.

## How it decides

For each product the planner considers every useful number of packs from shop A, filling the remainder from B. After the first A-only quantity that covers the target, further packs cannot make the total cheaper. The calculation uses integer cents and up to three decimal places for weight or volume. Counts must be whole numbers.

The extra trip is charged once for the entire split basket. The cheaper single shop wins on a tie with the split. If both shops have the same single-shop total, the list defaults to A.

The model assumes both shops stock all products at the entered per-pack prices. The first trip costs the same either way. It excludes stock limits, basket promotions and waste costs. Up to 60 products, 10,000 packs of each option per item, and an input maximum of 100,000 per field.

## Licence payment requests

The first real trip and all example baskets are free. Only pay once for repeat household use. This covers the v1 app and the shopping skill.

Choose **one** network. Compare the recipient, network and amount in your
wallet with the [v1 household licence](https://github.com/sabre-coder/buck-split-shop/blob/v1.0.0/LICENSE.md) and the **Use & licence** panel in the download. Stop if anything differs.
Cover network fees separately. Payments are irreversible. Keep your
confirmed transaction ID private as proof of payment.

<details>
<summary>Bitcoin mainnet · 4,200 sats (0.00004200 BTC)</summary>

![Bitcoin payment for repeat household use](payment/bitcoin.png)

`bc1qgrl4xqvdu03hwacv02jtky4cp6yls0fq05mywx`

[On-chain Bitcoin request](https://bips.dev/321/). No Lightning invoice.

</details>

<details>
<summary>Ethereum mainnet · 0.0014 native ETH</summary>

![Ethereum payment for repeat household use](payment/ethereum.png)

`0xb67072a78A7a59B9cD2d50605595d1Da4332b65F`

[Native transfer request](https://eips.ethereum.org/EIPS/eip-681). Chain 1.
The amount is 1,400,000,000,000,000 wei. No token approval is needed.

</details>

## Check the build

The source and finished HTML file are included. To check the maths and reproduce the file with Node.js 22, run the following in the project directory. No packages are needed.

```sh
node --test tests/*.test.mjs
node build.mjs --check
```

Run `node build.mjs` after a private edit. The output is `Split-Shop.html`. The release includes a SHA-256 checksum for the download. Source and tests were made with AI assistance. This project has no retailer affiliation.

For questions or faults, use [Issues](https://github.com/sabre-coder/buck-split-shop/issues). Please use made-up prices and omit personal details, payment records and private wallet information.
