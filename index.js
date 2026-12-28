const storageKey = "kakeibo-entries";
const form = document.getElementById("entry-form");
const entryList = document.getElementById("entry-list");
const balanceElement = document.getElementById("balance");
const messageElement = document.getElementById("app-message");
const currencyFormatter = new Intl.NumberFormat("ja-JP", {
  style: "currency",
  currency: "JPY",
});

if (
  !(form instanceof HTMLFormElement) ||
  !(entryList instanceof HTMLTableSectionElement) ||
  !(balanceElement instanceof HTMLElement) ||
  !(messageElement instanceof HTMLElement)
) {
  throw new Error("家計簿の画面要素を取得できませんでした。");
}

let entries = [];
let storageAvailable = true;

function showMessage(message) {
  messageElement.textContent = message;
  messageElement.hidden = message === "";
}

function isEntry(value) {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof value.date === "string" &&
    typeof value.item === "string" &&
    (value.type === "income" || value.type === "expense") &&
    Number.isSafeInteger(value.amount) &&
    value.amount > 0
  );
}

function renderEntries() {
  entryList.replaceChildren();

  if (entries.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "登録データはありません。";
    row.append(cell);
    entryList.append(row);
  } else {
    for (const entry of entries) {
      const row = document.createElement("tr");
      const values = [
        entry.date,
        entry.item,
        entry.type === "income" ? "収入" : "支出",
        currencyFormatter.format(entry.amount),
      ];

      for (const value of values) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.append(cell);
      }

      entryList.append(row);
    }
  }

  const balance = entries.reduce(
    (total, entry) =>
      total + (entry.type === "income" ? entry.amount : -entry.amount),
    0,
  );
  balanceElement.textContent = currencyFormatter.format(balance);
}

try {
  const savedEntries = localStorage.getItem(storageKey);
  if (savedEntries !== null) {
    const parsedEntries = JSON.parse(savedEntries);
    if (!Array.isArray(parsedEntries) || !parsedEntries.every(isEntry)) {
      throw new Error("保存データの形式が正しくありません。");
    }
    entries = parsedEntries;
  }
  renderEntries();
} catch (error) {
  storageAvailable = false;
  console.error("家計簿データを読み込めませんでした。", error);
  showMessage("保存データを読み込めませんでした。データ形式やブラウザ設定を確認してください。");
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!storageAvailable) {
    return;
  }

  const formData = new FormData(form);
  const amount = Number(formData.get("amount"));
  const newEntry = {
    date: String(formData.get("date")),
    item: String(formData.get("item")).trim(),
    type: String(formData.get("type")),
    amount,
  };

  if (!isEntry(newEntry)) {
    showMessage("入力内容を確認してください。");
    return;
  }

  const updatedEntries = [...entries, newEntry];

  try {
    localStorage.setItem(storageKey, JSON.stringify(updatedEntries));
  } catch (error) {
    console.error("家計簿データを保存できませんでした。", error);
    showMessage("データを保存できませんでした。ブラウザの保存領域を確認してください。");
    return;
  }

  entries = updatedEntries;
  renderEntries();
  form.reset();
  showMessage("");
});
