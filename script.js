const clock = document.querySelector("#clock");
const date = document.querySelector("#date");
const terminalForm = document.querySelector("#terminal-form");
const commandInput = document.querySelector("#command-input");
const output = document.querySelector("#terminal-output");
const portfolioUrl = "https://agustinasmontoro.vercel.app/";

const files = {
  "about.txt": "about",
  "projects.txt": "projects",
  "contact.txt": "contact",
};

function updateClock() {
  const now = new Date();
  clock.textContent = new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  date.textContent = new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
  }).format(now).replace(".", "");
}

function printRawLine(text) {
  const line = document.createElement("p");
  line.className = "terminal-command";
  line.textContent = text;
  output.append(line);
}

function printLine(text) {
  const line = document.createElement("p");
  line.className = "terminal-response";

  const prompt = document.createElement("span");
  prompt.className = "prompt";
  prompt.textContent = "> ";

  const content = document.createElement("span");
  content.textContent = text || "\u00a0";
  line.append(prompt, content);
  output.append(line);
}

function printHTML(id) {
  const template = document.getElementById(id);
  if (!template) return;

  const clone = template.cloneNode(true);
  clone.removeAttribute("id");
  clone.style.display = "block";

  Array.from(clone.children)
    .filter((child) => child.tagName === "P")
    .forEach((paragraph) => {
      if (paragraph.querySelector(".prompt")) return;

      const prompt = document.createElement("span");
      prompt.className = "prompt";
      prompt.textContent = "> ";

      const content = document.createElement("span");
      while (paragraph.firstChild) {
        content.append(paragraph.firstChild);
      }

      paragraph.append(prompt, content);
    });

  output.append(clone);
}

function forceScroll() {
  window.setTimeout(() => {
    output.scrollTo({
      top: output.scrollHeight,
      behavior: "smooth",
    });
  }, 10);
}

function handleCommand(command) {
  const parts = command.trim().split(/\s+/);
  const base = parts[0];
  const arg = parts[1];
  if (!base) return;

  if (command === "rm -rf /") {
    printLine("rm: cannot remove root");
  } else if (command === "222") {
    printLine("my fav angel number");
  } else if (base === "help") {
    printLine("commands:");
    printLine("ls, cat, whoami, pwd, clear");
  } else if (base === "ls") {
    printLine(Object.keys(files).join("   "));
  } else if (base === "cat") {
    if (!arg) {
      printLine("cat: missing operand");
    } else if (Object.prototype.hasOwnProperty.call(files, arg)) {
      printHTML(files[arg]);
    } else {
      printLine(`cat: ${arg}: No such file or directory`);
    }
  } else if (base === "whoami") {
    printLine("agustina :3");
  } else if (base === "pwd") {
    printLine("/home/agustina");
  } else if (base === "clear") {
    output.replaceChildren();
    printHTML("intro");
  } else {
    printLine(`${base}: command not found`);
  }

  forceScroll();
}

updateClock();
window.setInterval(updateClock, 30_000);

const desktopArea = document.querySelector(".desktop-area");
const desktopLayout = window.matchMedia("(min-width: 761px)");
const draggableWindows = desktopArea.querySelectorAll(".window");
const taskbarButtons = document.querySelectorAll(".taskbar-button");
const workspaceButtons = document.querySelectorAll(".workspace");
const workspaceElements = desktopArea.querySelectorAll("[data-workspace]");
const terminalWindow = document.querySelector("#terminal-window");
const welcomeWindow = document.querySelector("#welcome-window");
const asciiWindow = document.querySelector("#ascii-window");
const openAsciiButton = document.querySelector("[data-open-ascii]");
const windowActionButtons = document.querySelectorAll("[data-window-action]");
const taskbarButtonByWindowId = new Map(
  Array.from(taskbarButtons, (button) => [
    button.dataset.taskbarTarget,
    button,
  ]),
);
const closeButtonByWindowId = new Map(
  Array.from(windowActionButtons)
    .filter((button) => button.dataset.windowAction === "close")
    .map((button) => [button.dataset.windowTarget, button]),
);
let highestWindowZIndex = 1;
let currentWorkspace = "1";
const openWindows = new Set([
  "terminal-window",
  "welcome-window",
  "ascii-window",
]);
const minimizedWindows = new Set();
const lastFocusedWindowByWorkspace = {
  1: "terminal-window",
  2: "ascii-window",
};

function updateTaskbarState() {
  taskbarButtons.forEach((button) => {
    const windowElement = document.getElementById(
      button.dataset.taskbarTarget,
    );
    const isOpen =
      windowElement.dataset.workspace === currentWorkspace &&
      openWindows.has(windowElement.id);
    button.classList.toggle("is-open", isOpen);
    button.classList.toggle(
      "is-focused",
      isOpen &&
        !minimizedWindows.has(windowElement.id) &&
        lastFocusedWindowByWorkspace[currentWorkspace] === windowElement.id,
    );
  });
}

function focusWindow(windowElement) {
  if (windowElement.hidden) return;
  windowElement.style.zIndex = String(++highestWindowZIndex);
  lastFocusedWindowByWorkspace[currentWorkspace] = windowElement.id;
  updateTaskbarState();
}

function setWorkspace(workspaceId) {
  const previousWorkspace = currentWorkspace;
  const workspaceChanged = workspaceId !== previousWorkspace;
  currentWorkspace = workspaceId;
  if (workspaceChanged) {
    const direction =
      Number(workspaceId) > Number(previousWorkspace) ? "left" : "right";
    desktopArea.classList.remove(
      "workspace-slide-left",
      "workspace-slide-right",
    );
    void desktopArea.offsetWidth;
    desktopArea.classList.add(`workspace-slide-${direction}`);
  }

  workspaceButtons.forEach((button) => {
    const active = button.dataset.workspace === workspaceId;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  workspaceElements.forEach((element) => {
    const isOnWorkspace = element.dataset.workspace === workspaceId;
    const isWindow = element.classList.contains("window");
    element.hidden =
      !isOnWorkspace ||
      (isWindow &&
        (!openWindows.has(element.id) || minimizedWindows.has(element.id)));
  });
  openAsciiButton.setAttribute(
    "aria-expanded",
    String(
      workspaceId === "2" &&
        openWindows.has(asciiWindow.id) &&
        !minimizedWindows.has(asciiWindow.id),
    ),
  );

  const focusedWindowId = lastFocusedWindowByWorkspace[workspaceId];
  const focusedWindow = focusedWindowId
    ? document.getElementById(focusedWindowId)
    : null;
  if (focusedWindow && !focusedWindow.hidden) {
    focusWindow(focusedWindow);
  } else {
    updateTaskbarState();
  }
}

workspaceButtons.forEach((workspace) => {
  workspace.addEventListener("click", () => {
    setWorkspace(workspace.dataset.workspace);
  });
});

draggableWindows.forEach((windowElement) => {
  const dragHandle = windowElement.querySelector(".window-bar");
  let dragState = null;

  dragHandle.addEventListener("pointerdown", (event) => {
    if (!desktopLayout.matches || event.button !== 0 || event.target.closest(".window-controls, .window-menu")) {
      return;
    }

    event.preventDefault();
    const windowBounds = windowElement.getBoundingClientRect();
    const areaBounds = desktopArea.getBoundingClientRect();
    dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: windowBounds.left - areaBounds.left,
      top: windowBounds.top - areaBounds.top,
    };

    windowElement.style.left = `${dragState.left}px`;
    windowElement.style.top = `${dragState.top}px`;
    windowElement.style.right = "auto";
    focusWindow(windowElement);
    windowElement.classList.add("is-dragging");
    dragHandle.setPointerCapture(event.pointerId);
  });

  dragHandle.addEventListener("pointermove", (event) => {
    if (!dragState || event.pointerId !== dragState.pointerId) return;

    const maxLeft = Math.max(0, desktopArea.clientWidth - windowElement.offsetWidth);
    const maxTop = Math.max(0, desktopArea.clientHeight - windowElement.offsetHeight);
    const left = dragState.left + event.clientX - dragState.startX;
    const top = dragState.top + event.clientY - dragState.startY;
    windowElement.style.left = `${Math.min(maxLeft, Math.max(0, left))}px`;
    windowElement.style.top = `${Math.min(maxTop, Math.max(0, top))}px`;
  });

  const finishDragging = (event) => {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    dragState = null;
    windowElement.classList.remove("is-dragging");
    if (dragHandle.hasPointerCapture(event.pointerId)) {
      dragHandle.releasePointerCapture(event.pointerId);
    }
  };

  dragHandle.addEventListener("pointerup", finishDragging);
  dragHandle.addEventListener("pointercancel", finishDragging);
});

window.addEventListener("resize", () => {
  if (desktopLayout.matches) return;
  draggableWindows.forEach((windowElement) => {
    windowElement.style.removeProperty("left");
    windowElement.style.removeProperty("right");
    windowElement.style.removeProperty("top");
    windowElement.style.removeProperty("z-index");
    windowElement.classList.remove("is-dragging");
  });
});

function openWindow(windowElement) {
  openWindows.add(windowElement.id);
  minimizedWindows.delete(windowElement.id);
  setWorkspace(windowElement.dataset.workspace);
  focusWindow(windowElement);
}

function getFallbackWindow(closedWindow) {
  return Array.from(draggableWindows).find(
    (windowElement) =>
      windowElement !== closedWindow &&
      windowElement.dataset.workspace === currentWorkspace &&
      openWindows.has(windowElement.id) &&
      !minimizedWindows.has(windowElement.id),
  );
}

function minimizeWindow(windowElement) {
  if (!openWindows.has(windowElement.id)) return;

  focusWindow(windowElement);
  minimizedWindows.add(windowElement.id);
  const fallbackWindow = getFallbackWindow(windowElement);
  if (lastFocusedWindowByWorkspace[currentWorkspace] === windowElement.id) {
    lastFocusedWindowByWorkspace[currentWorkspace] =
      fallbackWindow ? fallbackWindow.id : null;
  }
  setWorkspace(currentWorkspace);
  const focusTarget = fallbackWindow ?? windowElement;
  taskbarButtonByWindowId.get(focusTarget.id).focus();
}

function closeWindow(windowElement) {
  if (!openWindows.has(windowElement.id)) return;

  focusWindow(windowElement);
  openWindows.delete(windowElement.id);
  minimizedWindows.delete(windowElement.id);
  const fallbackWindow = getFallbackWindow(windowElement);
  if (lastFocusedWindowByWorkspace[currentWorkspace] === windowElement.id) {
    lastFocusedWindowByWorkspace[currentWorkspace] =
      fallbackWindow ? fallbackWindow.id : null;
  }
  setWorkspace(currentWorkspace);
  const focusTarget = fallbackWindow ?? windowElement;
  taskbarButtonByWindowId.get(focusTarget.id).focus();
}

openAsciiButton.addEventListener("click", () => {
  openWindow(asciiWindow);
  closeButtonByWindowId.get(asciiWindow.id).focus();
});

windowActionButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const windowElement = document.getElementById(
      button.dataset.windowTarget,
    );
    if (button.dataset.windowAction === "minimize") {
      minimizeWindow(windowElement);
    } else {
      closeWindow(windowElement);
    }
  });
});

taskbarButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const windowElement = document.getElementById(
      button.dataset.taskbarTarget,
    );
    openWindow(windowElement);
    if (windowElement.classList.contains("terminal-window")) {
      commandInput.focus();
    }
  });
});

setWorkspace(currentWorkspace);

document.querySelector(".shortcut[href='#command-input']").addEventListener("click", () => {
  window.setTimeout(() => commandInput.focus(), 0);
});

terminalForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const command = commandInput.value.trim();
  if (!command) return;

  printRawLine(`agustina@kde-plasma:~$ ${command}`);
  commandInput.value = "";
  handleCommand(command.toLowerCase());
});

printHTML("intro");
forceScroll();
