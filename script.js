const apiKey = "33322291617581f3ca5f0b952957fac1";

const cityInput   = document.getElementById("city");
const searchBtn   = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");

// ── Meteocons icon map ───────────────────────────
const meteoMap = {
    "01d": "clear-day",
    "01n": "clear-night",
    "02d": "partly-cloudy-day",
    "02n": "partly-cloudy-night",
    "03d": "cloudy",
    "03n": "cloudy",
    "04d": "overcast-day",
    "04n": "overcast-night",
    "09d": "drizzle",
    "09n": "drizzle",
    "10d": "rain",
    "10n": "rain",
    "11d": "thunderstorms-rain",
    "11n": "thunderstorms-rain",
    "13d": "snow",
    "13n": "snow",
    "50d": "fog-day",
    "50n": "fog-night",
};

function getMeteoIcon(iconCode) {
    return `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
}

// ── Format unix timestamp → 12hr time ───────────
function formatTime(unix, timezone) {
    const date = new Date((unix + timezone) * 1000);
    let h      = date.getUTCHours();
    let m      = date.getUTCMinutes();
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    m = m < 10 ? "0" + m : m;
    return `${h}:${m} ${ampm}`;
}

// ── Suggestion dropdown ──────────────────────────
const suggestionBox = document.createElement("ul");
suggestionBox.id = "suggestions";
cityInput.parentNode.insertBefore(suggestionBox, cityInput.nextSibling);

// ── Render weather ───────────────────────────────
function renderWeather(data) {
    document.getElementById("temp").innerHTML      = Math.round(data.main.temp) + "°C";
    document.getElementById("cityName").innerHTML  = data.name + ", " + data.sys.country;
    document.getElementById("condition").innerHTML = data.weather[0].description;
    document.getElementById("humidity").innerHTML  = data.main.humidity + "%";
    document.getElementById("wind").innerHTML      = data.wind.speed + " km/h";
    document.getElementById("icon").src            = getMeteoIcon(data.weather[0].icon);
    document.getElementById("icon").alt            = data.weather[0].description;

    // ✅ Cloudiness, Sunrise, Sunset
    document.getElementById("clouds").innerHTML  = data.clouds.all + "%";
    document.getElementById("sunrise").innerHTML = formatTime(data.sys.sunrise, data.timezone);
    document.getElementById("sunset").innerHTML  = formatTime(data.sys.sunset,  data.timezone);
}

// ── Fetch by city name ───────────────────────────
async function getWeather(city) {
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`;

    try {
        const response = await fetch(url);

        if (response.status === 404) {
            alert("City not found. Check the spelling and try again.");
            return;
        }
        if (!response.ok) {
            alert("Something went wrong. Please try again.");
            return;
        }

        const data = await response.json();
        renderWeather(data);

    } catch (error) {
        alert("Network error. Check your internet connection.");
    }
}

// ── Fetch by coordinates ─────────────────────────
async function getWeatherByCoords(lat, lon) {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;

    try {
        const response = await fetch(url);

        if (!response.ok) {
            alert("Could not get weather for your location.");
            return;
        }

        const data = await response.json();
        renderWeather(data);

    } catch (error) {
        alert("Network error. Check your internet connection.");
    }
}

// ── Fetch suggestions ────────────────────────────
let debounceTimer;

async function fetchSuggestions(query) {
    if (query.length < 2) { clearSuggestions(); return; }

    const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&appid=${apiKey}`;

    try {
        const response = await fetch(url);
        const data     = await response.json();
        showSuggestions(data);
    } catch (error) {
        clearSuggestions();
    }
}

// ── Show suggestions ─────────────────────────────
function showSuggestions(results) {
    clearSuggestions();
    if (!results || results.length === 0) return;

    results.forEach((place) => {
        const li = document.createElement("li");

        const citySpan         = document.createElement("span");
        citySpan.className     = "city-name";
        citySpan.textContent   = place.name;

        const regionSpan       = document.createElement("span");
        regionSpan.className   = "city-region";
        regionSpan.textContent = [place.state, place.country].filter(Boolean).join(", ");

        li.innerHTML = `<i class="bi bi-geo-alt" style="color:#0077ff;font-size:16px;"></i>`;
        li.appendChild(citySpan);
        li.appendChild(regionSpan);

        li.addEventListener("click", () => {
            cityInput.value = place.name;
            clearSuggestions();
            getWeather(place.name);
        });

        suggestionBox.appendChild(li);
    });
}

// ── Clear suggestions ────────────────────────────
function clearSuggestions() {
    suggestionBox.innerHTML = "";
}

// ── Input with debounce ──────────────────────────
cityInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        fetchSuggestions(cityInput.value.trim());
    }, 300);
});

// ── Close on outside click ───────────────────────
document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-box")) clearSuggestions();
});

// ── Keyboard navigation ──────────────────────────
cityInput.addEventListener("keydown", (e) => {
    const items  = suggestionBox.querySelectorAll("li");
    const active = suggestionBox.querySelector("li.active");
    let index    = [...items].indexOf(active);

    if (e.key === "ArrowDown") {
        e.preventDefault();
        if (index < items.length - 1) {
            active?.classList.remove("active");
            items[index + 1].classList.add("active");
            cityInput.value = items[index + 1].querySelector(".city-name").textContent;
        }
    }

    if (e.key === "ArrowUp") {
        e.preventDefault();
        if (index > 0) {
            active?.classList.remove("active");
            items[index - 1].classList.add("active");
            cityInput.value = items[index - 1].querySelector(".city-name").textContent;
        }
    }

    if (e.key === "Enter") {
        const city = active
            ? active.querySelector(".city-name").textContent
            : cityInput.value.trim();
        if (city === "") { alert("Please enter a city name."); return; }
        clearSuggestions();
        getWeather(city);
    }

    if (e.key === "Escape") clearSuggestions();
});

// ── Search button ────────────────────────────────
searchBtn.addEventListener("click", () => {
    const city = cityInput.value.trim();
    if (city === "") { alert("Please enter a city name."); return; }
    clearSuggestions();
    getWeather(city);
});

// ── Location button ──────────────────────────────
locationBtn.addEventListener("click", () => {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser.");
        return;
    }

    locationBtn.innerHTML = `<i class="bi bi-geo-alt-fill"></i> Locating...`;
    locationBtn.disabled  = true;

    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            const { latitude, longitude } = pos.coords;
            await getWeatherByCoords(latitude, longitude);
            locationBtn.innerHTML = `<i class="bi bi-geo-alt-fill"></i> Current Location`;
            locationBtn.disabled  = false;
        },
        (error) => {
            locationBtn.innerHTML = `<i class="bi bi-geo-alt-fill"></i> Current Location`;
            locationBtn.disabled  = false;

            if (error.code === error.PERMISSION_DENIED)
                alert("Location access denied. Allow permission and try again.");
            else if (error.code === error.POSITION_UNAVAILABLE)
                alert("Location unavailable. Try again.");
            else
                alert("Location request timed out. Try again.");
        }
    );
});
// ── Wind degree → direction ──────────────────────
function getWindDirection(deg) {
    const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE",
                  "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
    return dirs[Math.round(deg / 22.5) % 16];
}
function renderWeather(data) {
    document.getElementById("temp").innerHTML      = Math.round(data.main.temp) + "°C";
    document.getElementById("cityName").innerHTML  = data.name + ", " + data.sys.country;
    document.getElementById("condition").innerHTML = data.weather[0].description;
    document.getElementById("humidity").innerHTML  = data.main.humidity + "%";
    document.getElementById("wind").innerHTML      = data.wind.speed + " km/h";
    document.getElementById("icon").src            = getMeteoIcon(data.weather[0].icon);
    document.getElementById("icon").alt            = data.weather[0].description;
    document.getElementById("clouds").innerHTML    = data.clouds.all + "%";
    document.getElementById("sunrise").innerHTML   = formatTime(data.sys.sunrise, data.timezone);
    document.getElementById("sunset").innerHTML    = formatTime(data.sys.sunset,  data.timezone);


    document.getElementById("pressure").innerHTML  = data.main.pressure + " hPa";
    document.getElementById("rainChance").innerHTML = (data.rain?.["1h"] ? "🌧 " + data.rain["1h"] + " mm" : "0%");
    document.getElementById("windDir").innerHTML   = getWindDirection(data.wind.deg);
}
