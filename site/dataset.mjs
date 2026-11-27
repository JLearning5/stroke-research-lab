const search = document.querySelector("#field-search");
const rows = [...document.querySelectorAll("#field-table tr")];
const empty = document.querySelector("#field-empty");
const status = document.querySelector("#field-status");
search.addEventListener("input", () => {
  const term = search.value.trim().toLowerCase();
  let found = 0;
  for (const row of rows) {
    row.hidden = !row.textContent.toLowerCase().includes(term);
    if (!row.hidden) found++;
  }
  empty.hidden = found !== 0;
  status.textContent = found === 1 ? "1 matching field" : `${found} matching fields`;
});
