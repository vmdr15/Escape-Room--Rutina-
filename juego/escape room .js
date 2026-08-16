const timeLabels = ["Mañana", "Tarde", "Noche"];
const statusMap = [
  { label: "Batería 78%", color: "#7fe7d1" },
  { label: "Temp 21°", color: "#f5d57a" },
  { label: "Estrés alto", color: "#ffb26b" }
];

const inventoryState = {
  items: ["Llave", "Tarjeta"],
  selected: null
};

const timeState = { index: 0 };

const inventorySlot = document.getElementById("inventorySlot");
const inventoryMenu = document.getElementById("inventoryMenu");
const useActionButton = document.getElementById("useActionButton");
const detailPanel = document.getElementById("detailPanel");
const diaryPanel = document.getElementById("diaryPanel");
const toast = document.getElementById("toast");
const routineButton = document.getElementById("routineButton");
const diaryButton = document.getElementById("diaryButton");
const screenFade = document.getElementById("screenFade");
const timeLabel = document.getElementById("timeLabel");
const statusValue = document.getElementById("statusValue");
const detailTitle = document.getElementById("detailTitle");
const detailText = document.getElementById("detailText");
const detailActions = document.getElementById("detailActions");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1600);
}

function updateInventoryUI() {
  const hasItems = inventoryState.items.length > 0;
  inventorySlot.classList.toggle("empty", !hasItems);
  inventorySlot.innerHTML = hasItems
    ? `<span class="tiny">${inventoryState.items[0]}</span>`
    : '<span class="tiny">Inventario</span>';

  useActionButton.disabled = !hasItems;
}

function toggleInventoryMenu(forceOpen) {
  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !inventoryMenu.classList.contains("open");
  inventoryMenu.classList.toggle("open", shouldOpen);
}

function setTime(index) {
  timeState.index = (index + timeLabels.length) % timeLabels.length;
  timeLabel.textContent = timeLabels[timeState.index];
  const status = statusMap[timeState.index];
  statusValue.textContent = status.label;
  statusValue.style.color = status.color;
  statusValue.style.borderColor = `${status.color}55`;
  statusValue.style.background = `${status.color}1a`;
}

function openDetail(item) {
  const name = item.dataset.name;
  const description = item.dataset.description || "Sin descripción disponible.";
  const actions = (item.dataset.actions || "Leer").split(",");

  detailTitle.textContent = name;
  detailText.textContent = description;
  detailActions.innerHTML = "";

  actions.forEach((action) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = action.trim();
    button.className = "detail-action";
    button.addEventListener("click", () => {
      showToast(`${action.trim()} en ${name}`);
      if (name === "Casillero" && action.trim() === "Abrir") {
        inventoryState.items.push("Tarjeta");
        updateInventoryUI();
        showToast("¡Objetos añadidos al inventario!");
      }
      if (name === "Nota" && action.trim() === "Leer") {
        diaryPanel.classList.add("visible");
      }
    });
    detailActions.appendChild(button);
  });

  detailPanel.classList.add("visible");
}

function closeDetail() {
  detailPanel.classList.remove("visible");
}

const interactiveObjects = document.querySelectorAll(".object");
interactiveObjects.forEach((item) => {
  item.addEventListener("click", (event) => {
    event.stopPropagation();
    openDetail(item);
  });
});

document.getElementById("closePanel").addEventListener("click", closeDetail);

document.addEventListener("click", (event) => {
  if (!event.target.closest(".object") && !event.target.closest(".detail-panel")) {
    closeDetail();
  }
  if (!event.target.closest("#inventorySlot") && !event.target.closest(".inventory-menu") && !event.target.closest(".inventory-item")) {
    toggleInventoryMenu(false);
  }
});

inventorySlot.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleInventoryMenu();
});

inventoryMenu.querySelectorAll(".inventory-item").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;
    if (action === "use" && inventoryState.items.length) {
      showToast(`Usando ${inventoryState.items[0]}`);
    }
    if (action === "combine") {
      showToast("Combinar objetos");
    }
    if (action === "discard") {
      inventoryState.items.pop();
      updateInventoryUI();
      showToast("Objeto descartado");
    }
    toggleInventoryMenu(false);
  });
});

routineButton.addEventListener("click", () => {
  screenFade.classList.add("visible");
  setTimeout(() => {
    setTime(timeState.index + 1);
    screenFade.classList.remove("visible");
    showToast(`Turno: ${timeLabels[timeState.index]}`);
  }, 500);
});

diaryButton.addEventListener("click", () => {
  diaryPanel.classList.toggle("visible");
});

useActionButton.addEventListener("click", () => {
  if (inventoryState.items.length) {
    showToast(`Usar ${inventoryState.items[0]}`);
  }
});

updateInventoryUI();
setTime(0);
