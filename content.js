const title = document.querySelector("h1")?.innerText || document.title;

let price = "Unknown price";
const regex = /(KSh|KES)\s?\d[\d,]*/i;

document.querySelectorAll("span, div, p").forEach(el => {
  const t = el.innerText;
  if (regex.test(t)) price = t.match(regex)[0];
});

chrome.runtime.sendMessage({
  action: "DISPLAY_PRODUCT",
  product: { title, price }
});
