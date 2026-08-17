const timeLabels = ["Mañana", "Tarde", "Noche"];
const statusMap = [
  { label: "Batería 78%", color: "#8ef7c2" },
  { label: "Temp 21°", color: "#f6d570" },
  { label: "Estrés alto", color: "#ffb26b" }
];

const state = {
  screen: "menu",
  mode: "look",
  timeIndex: 0,
  selectedInventory: null,
  inventory: [],
  lastSaved: null
};

const mainMenu = document.getElementById("mainMenu");
const settingsPanel = document.getElementById("settingsPanel");
const gameScreen = document.getElementById("gameScreen");
const timeLabel = document.getElementById("timeLabel");
const statusValue = document.getElementById("statusValue");
const toast = document.getElementById("toast");
const screenFade = document.getElementById("screenFade");
const diaryPanel = document.getElementById("diaryPanel");
const detailPanel = document.getElementById("detailPanel");
const detailTitle = document.getElementById("detailTitle");
const detailText = document.getElementById("detailText");
const detailActions = document.getElementById("detailActions");
const inventoryMenu = document.getElementById("inventoryMenu");
const inventoryBox = document.getElementById("inventoryBox");
const useActionButton = document.getElementById("useActionButton");
const diaryButton = document.getElementById("diaryButton");
const fullscreenToggle = document.getElementById("fullscreenToggle");
const hasMenu = Boolean(mainMenu);
const hasGameScreen = Boolean(gameScreen);

function applyRoutineChange(index, label, message) {
  if (typeof index !== "number") return;

  state.timeIndex = index;
  updateStatusUI();
  saveGame();
  showToast(message || `${label} activado`);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 1600);
}

function setScreen(name) {
  state.screen = name;
  if (mainMenu) mainMenu.classList.toggle("active", name === "menu");
  if (settingsPanel) settingsPanel.classList.toggle("visible", name === "settings");
  if (gameScreen) gameScreen.classList.toggle("active", name === "game");
}

function saveGame() {
  try {
    localStorage.setItem("routineSave", JSON.stringify({
      timeIndex: state.timeIndex,
      inventory: state.inventory,
      selectedInventory: state.selectedInventory,
      mode: state.mode
    }));
  } catch (error) {
    console.warn("No se pudo guardar la partida:", error);
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem("routineSave");
    if (!raw) return false;

    const data = JSON.parse(raw);
    state.timeIndex = data.timeIndex ?? 0;
    state.inventory = Array.isArray(data.inventory) ? data.inventory : [];
    state.selectedInventory = data.selectedInventory ?? null;
    state.mode = data.mode ?? "look";
    return true;
  } catch (error) {
    console.warn("No se pudo cargar la partida:", error);
    return false;
  }
}

function updateStatusUI() {
  const currentStatus = statusMap[state.timeIndex];
  timeLabel.textContent = timeLabels[state.timeIndex];
  statusValue.textContent = currentStatus.label;
  statusValue.style.color = currentStatus.color;
  statusValue.style.borderColor = currentStatus.color;
  statusValue.style.background = `${currentStatus.color}20`;
}

function updateInventoryUI() {
  inventoryBox.innerHTML = "";

  for (let i = 0; i < 6; i += 1) {
    const item = state.inventory[i] || "";
    const button = document.createElement("button");
    button.type = "button";
    button.className = `slot ${item ? "" : "empty"}`;
    button.textContent = item || "Vacío";
    button.classList.toggle("selected", item && state.selectedInventory === item);

    if (item) {
      button.addEventListener("click", () => {
        state.selectedInventory = state.selectedInventory === item ? null : item;
        updateInventoryUI();
        useActionButton.disabled = !state.selectedInventory;
        showToast(state.selectedInventory ? `${item} seleccionado` : "Selección cancelada");
      });
    }

    inventoryBox.appendChild(button);
  }

  const hasSelected = Boolean(state.selectedInventory);
  useActionButton.disabled = !hasSelected;
  useActionButton.classList.toggle("active", hasSelected && state.mode === "use");
}

function toggleInventoryMenu(forceOpen) {
  const shouldOpen = typeof forceOpen === "boolean" ? forceOpen : !inventoryMenu.classList.contains("open");
  inventoryMenu.classList.toggle("open", shouldOpen);
}

function updateActionButtons() {
  document.querySelectorAll(".action-btn").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === state.mode);
  });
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
    button.className = "detail-action";
    button.textContent = action.trim();
    button.addEventListener("click", () => {
      showToast(`${action.trim()} en ${name}`);

      if (name === "Casillero" && action.trim() === "Abrir") {
        if (!state.inventory.includes("Tarjeta")) {
          state.inventory.push("Tarjeta");
          updateInventoryUI();
          showToast("Tarjeta añadida");
        }
      }

      if (name === "Calendario" && action.trim() === "Girar") {
        applyRoutineChange((state.timeIndex + 1) % timeLabels.length, timeLabels[(state.timeIndex + 1) % timeLabels.length], `Turno cambiado a ${timeLabels[(state.timeIndex + 1) % timeLabels.length]}`);
      }

      if (name === "Enchufe" && action.trim() === "Accionar") {
        applyRoutineChange(0, "Mañana", "La luz vuelve a encenderse; ahora es Mañana");
      }

      if (name === "Puerta" && action.trim() === "Abrir") {
        if (state.inventory.includes("Tarjeta")) {
          applyRoutineChange(0, "Mañana", "La puerta se desbloquea con la tarjeta en horario de luz");
        } else {
          showToast("Falta la tarjeta");
        }
      }

      if (name === "Nota" && action.trim() === "Leer") {
        diaryPanel.classList.add("visible");
      }

      saveGame();
    });
    detailActions.appendChild(button);
  });

  detailPanel.classList.add("visible");
}

function closePanels() {
  detailPanel.classList.remove("visible");
  diaryPanel.classList.remove("visible");
  settingsPanel.classList.remove("visible");
  if (state.screen === "game") {
    setScreen("game");
  }
}

document.querySelectorAll(".pixel-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.action;

    if (action === "play") {
      resetState();
      saveGame();
      window.location.href = "../juego/escape room.html";
    }

    if (action === "continue") {
      const loaded = loadGame();
      if (!loaded) {
        showToast("No hay guardado");
        return;
      }
      window.location.href = "../juego/escape room.html";
    }

    if (action === "settings") {
      setScreen("settings");
      if (settingsPanel) settingsPanel.classList.add("visible");
    }

    if (action === "backMenu") {
      setScreen("menu");
      if (settingsPanel) settingsPanel.classList.remove("visible");
    }

    if (action === "exit") {
      if (window.close) {
        window.close();
      } else {
        window.location.href = "about:blank";
      }
    }
  });
});

document.querySelectorAll(".action-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const nextMode = button.dataset.mode || "look";
    state.mode = nextMode;
    updateActionButtons();
    showToast(nextMode === "look" ? "Modo mirar" : nextMode === "examine" ? "Modo examinar" : "Modo usar");
  });
});

useActionButton.addEventListener("click", () => {
  if (!state.selectedInventory) {
    showToast("Selecciona un objeto");
    return;
  }
  state.mode = "use";
  updateActionButtons();
  showToast(`Usar ${state.selectedInventory}`);
});

diaryButton.addEventListener("click", () => {
  diaryPanel.classList.toggle("visible");
});

document.getElementById("closePanel").addEventListener("click", () => {
  detailPanel.classList.remove("visible");
});

document.addEventListener("click", (event) => {
  const clickedInventory = event.target.closest(".slot");
  const clickedMenuItem = event.target.closest(".inventory-item");

  if (!event.target.closest(".object") && !event.target.closest(".detail-panel") && !clickedInventory) {
    detailPanel.classList.remove("visible");
  }

  if (!event.target.closest("#inventoryMenu") && !event.target.closest(".slot")) {
    inventoryMenu.classList.remove("open");
  }

  if (clickedMenuItem) {
    const action = clickedMenuItem.dataset.action;
    if (action === "use") {
      if (!state.selectedInventory) {
        showToast("No hay objeto seleccionado");
      } else {
        showToast(`Usar ${state.selectedInventory}`);
      }
    }

    if (action === "combine") {
      showToast("Combinar objetos");
    }

    if (action === "discard") {
      if (state.selectedInventory) {
        state.inventory = state.inventory.filter((item) => item !== state.selectedInventory);
        state.selectedInventory = null;
        updateInventoryUI();
        showToast("Objeto descartado");
      }
    }

    inventoryMenu.classList.remove("open");
  }
});

const interactiveObjects = document.querySelectorAll(".object");
interactiveObjects.forEach((item) => {
  item.addEventListener("click", (event) => {
    event.stopPropagation();
    if (state.mode === "use" && state.selectedInventory) {
      showToast(`Usar ${state.selectedInventory} en ${item.dataset.name}`);
      saveGame();
      return;
    }
    openDetail(item);
  });
});

inventoryBox.addEventListener("click", (event) => {
  const slot = event.target.closest(".slot");
  if (!slot || slot.classList.contains("empty")) return;
  const itemName = slot.textContent.trim();
  state.selectedInventory = state.selectedInventory === itemName ? null : itemName;
  updateInventoryUI();
  useActionButton.disabled = !state.selectedInventory;
  showToast(state.selectedInventory ? `${itemName} seleccionado` : "Selección cancelada");
});

const inventoryTrigger = document.getElementById("inventoryBox");
inventoryTrigger.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  toggleInventoryMenu();
});

inventoryTrigger.addEventListener("click", (event) => {
  const slot = event.target.closest(".slot");
  if (!slot) {
    toggleInventoryMenu(false);
  }
});

inventoryTrigger.addEventListener("dblclick", () => {
  toggleInventoryMenu();
});

document.getElementById("inventoryBox").addEventListener("click", (event) => {
  if (event.target.closest(".slot.empty")) {
    toggleInventoryMenu(false);
  }
});

const settingsButtons = document.querySelectorAll("[data-action='backMenu']");
settingsButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setScreen("menu");
    settingsPanel.classList.remove("visible");
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (settingsPanel.classList.contains("visible")) {
      setScreen("menu");
      settingsPanel.classList.remove("visible");
    }
    if (diaryPanel.classList.contains("visible")) {
      diaryPanel.classList.remove("visible");
    }
    if (detailPanel.classList.contains("visible")) {
      detailPanel.classList.remove("visible");
    }
  }

  if (event.key === "Enter" && state.screen === "menu") {
    setScreen("game");
  }
});

fullscreenToggle.addEventListener("change", () => {
  if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen();
  } else if (document.exitFullscreen) {
    document.exitFullscreen();
  }
});

function resetState() {
  state.timeIndex = 0;
  state.inventory = [];
  state.selectedInventory = null;
  state.mode = "look";
}

function initialize() {
  const loaded = loadGame();

  if (!loaded) {
    resetState();
  }

  if (timeLabel && statusValue) {
    updateStatusUI();
  }

  if (inventoryBox) {
    updateInventoryUI();
  }

  if (document.querySelectorAll(".action-btn").length) {
    updateActionButtons();
  }

  if (hasMenu) {
    setScreen("menu");
  } else if (hasGameScreen) {
    setScreen("game");
  }
}

initialize();
