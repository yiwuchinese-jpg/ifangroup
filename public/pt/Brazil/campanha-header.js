const groupHeader = document.querySelector("[data-group-header]");

if (groupHeader) {
  const toggle = groupHeader.querySelector(".group-toggle");
  const navigation = groupHeader.querySelector(".group-navigation");
  const headerSelectors = groupHeader.querySelectorAll(".group-header-row > details");
  const countryMenu = groupHeader.querySelector(".group-menu-countries");
  const countryPanel = countryMenu?.querySelector(".group-country-panel");
  const continentControls = countryPanel?.querySelector(".group-country-regions");
  const countryList = countryPanel?.querySelector("[data-market-countries]");
  let loadingMarkets = false;
  let marketsLoaded = false;

  const closeNavigation = () => {
    toggle.setAttribute("aria-expanded", "false");
    navigation.querySelector("details[open]")?.removeAttribute("open");
  };

  function sameOriginPath(value) {
    if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return false;
    const url = new URL(value, location.origin);
    return url.origin === location.origin && url.pathname === value;
  }

  async function loadCountries() {
    if (loadingMarkets || marketsLoaded || !continentControls || !countryList) return;
    loadingMarkets = true;
    try {
      const response = await fetch("/market-list.json");
      if (!response.ok) return;
      const data = await response.json();
      if (!Array.isArray(data?.regions)) return;

      const regions = data.regions.filter((region) => region &&
        typeof region.id === "string" && typeof region.label === "string" &&
        Array.isArray(region.countries) && region.countries.length > 0);
      if (!regions.length) return;
      const currentPath = location.pathname.replace(/\/$/, "");
      const isCurrentMarket = (href) => currentPath === href || currentPath.startsWith(`${href}/`);
      const initialRegion = regions.find((region) =>
        region.countries.some((country) => country?.href && isCurrentMarket(country.href)))
        ?? regions.find((region) => region.id === "south-america")
        ?? regions[0];

      const continentButtons = new Map();
      for (const region of regions) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = region.label;
        button.addEventListener("click", () => showContinent(region));
        continentButtons.set(region.id, button);
      }

      function showContinent(region) {
        for (const [id, button] of continentButtons) {
          button.setAttribute("aria-pressed", String(id === region.id));
        }
        const items = [];
        for (const country of region.countries) {
          if (!country || typeof country.name !== "string" || !/^[A-Z]{2}$/.test(country.code)) continue;
          const isLive = sameOriginPath(country.href);
          const item = document.createElement("li");
          const row = document.createElement(isLive ? "a" : "span");
          row.className = "group-country-row";
          if (isLive) {
            row.href = country.href;
            if (isCurrentMarket(country.href)) {
              row.setAttribute("aria-current", currentPath === country.href ? "page" : "location");
            }
          }

          const flag = document.createElement("img");
          flag.className = "group-country-flag";
          flag.alt = "";
          flag.width = 24;
          flag.height = 18;
          flag.loading = "lazy";
          if (sameOriginPath(country.flag)) flag.src = country.flag;

          const name = document.createElement("span");
          name.textContent = country.name;
          const status = document.createElement("span");
          status.className = "group-country-status";
          status.textContent = isLive ? "Disponível" : "Em breve";
          row.append(flag, name, status);
          item.append(row);
          items.push(item);
        }
        countryList.setAttribute("aria-label", region.label);
        countryList.replaceChildren(...items);
        countryList.scrollTop = 0;
      }

      const focusedPath = countryList.contains(document.activeElement)
        ? document.activeElement.getAttribute("href")
        : null;
      continentControls.replaceChildren(...continentButtons.values());
      continentControls.hidden = false;
      countryPanel.dataset.ready = "";
      showContinent(initialRegion);
      if (focusedPath && countryMenu.open) {
        const focusedLink = [...countryList.querySelectorAll("a")].find((link) => link.getAttribute("href") === focusedPath);
        (focusedLink ?? countryMenu.querySelector("summary")).focus();
      }
      marketsLoaded = true;
    } catch {
      // Keep the fallback link and retry the next time the chooser opens.
    } finally {
      loadingMarkets = false;
    }
  }

  toggle.hidden = false;
  groupHeader.dataset.enhanced = "";

  toggle.addEventListener("click", () => {
    if (toggle.getAttribute("aria-expanded") === "true") closeNavigation();
    else {
      for (const selector of headerSelectors) selector.open = false;
      toggle.setAttribute("aria-expanded", "true");
    }
  });

  for (const selector of headerSelectors) {
    selector.addEventListener("toggle", () => {
      if (!selector.open) return;
      closeNavigation();
      if (selector === countryMenu) void loadCountries();
    });
  }

  document.addEventListener("click", (event) => {
    if (!groupHeader.contains(event.target)) closeNavigation();
    for (const selector of headerSelectors) {
      if (!selector.contains(event.target)) selector.open = false;
    }
  });

  groupHeader.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const activeMenu = groupHeader.querySelector("details[open]");
    if (activeMenu) {
      activeMenu.removeAttribute("open");
      activeMenu.querySelector("summary").focus();
    } else if (toggle.getAttribute("aria-expanded") === "true") {
      closeNavigation();
      toggle.focus();
    }
  });
}
