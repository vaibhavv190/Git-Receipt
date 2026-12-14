// Small UI helpers that are not part of the receipt logic.
// Step 3 will add motion (magnetic buttons, scroll reveals) next to this.

// GitHub launched in 2008, so that is the earliest year worth offering.
const FIRST_YEAR = 2008;

function fillYearOptions() {
  const select = document.getElementById("year-select");
  if (!select) return;

  const thisYear = new Date().getFullYear();

  for (let year = thisYear; year >= FIRST_YEAR; year -= 1) {
    const option = document.createElement("option");
    option.value = String(year);
    option.textContent = String(year);
    select.appendChild(option);
  }

  select.value = String(thisYear);
}

fillYearOptions();
