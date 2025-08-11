const apiKey = "f01f365b8edb0d4d57867ed29cff4c43";
let map = L.map("map").setView([20, 77], 5);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

let marker;
const weatherInfo = document.getElementById("weatherInfo");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const suggestions = document.getElementById("suggestions");

// Adjust map padding so marker isn't hidden
function adjustMapPadding() {
  if (!weatherInfo.classList.contains("hidden")) {
    if (window.innerWidth <= 640) {
      map.setPadding({ bottom: weatherInfo.offsetHeight + 20, top: 20 });
    } else {
      map.setPadding({ right: weatherInfo.offsetWidth + 20, top: 20 });
    }
  } else {
    map.setPadding({ top: 0, right: 0, bottom: 0, left: 0 });
  }
}

// Fetch weather
async function getWeather(lat, lon, place) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`;
  const res = await fetch(url);
  const data = await res.json();

  if (data.cod !== 200) {
    weatherInfo.innerHTML = `<p class="text-red-500">Weather data not found.</p>`;
    weatherInfo.classList.remove("hidden");
    adjustMapPadding();
    return;
  }

  weatherInfo.innerHTML = `
    <div class="flex items-center space-x-4">
      <img src="https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png" alt="icon">
      <div>
        <h2 class="text-lg font-bold">${place || data.name}</h2>
        <p class="capitalize text-gray-600">${data.weather[0].description}</p>
      </div>
    </div>
    <div class="mt-4 grid grid-cols-2 gap-3 text-sm">
      <p>🌡 Temp: ${Math.round(data.main.temp)}°C</p>
      <p>🤗 Feels: ${Math.round(data.main.feels_like)}°C</p>
      <p>💧 Humidity: ${data.main.humidity}%</p>
      <p>💨 Wind: ${data.wind.speed} m/s</p>
      <p>🌅 Sunrise: ${new Date(data.sys.sunrise * 1000).toLocaleTimeString()}</p>
      <p>🌇 Sunset: ${new Date(data.sys.sunset * 1000).toLocaleTimeString()}</p>
    </div>
  `;

  if (window.innerWidth <= 640) {
    weatherInfo.style.top = "auto";
    weatherInfo.style.bottom = "0";
    weatherInfo.style.left = "0";
    weatherInfo.style.right = "0";
    weatherInfo.style.width = "100%";
    weatherInfo.style.borderRadius = "0.75rem 0.75rem 0 0";
  } else {
    weatherInfo.style.top = "1.25rem";
    weatherInfo.style.right = "1.25rem";
    weatherInfo.style.left = "auto";
    weatherInfo.style.bottom = "auto";
    weatherInfo.style.width = "20rem";
    weatherInfo.style.borderRadius = "0.75rem";
  }

  weatherInfo.classList.remove("hidden");
  adjustMapPadding();
}

// Reverse geocode
async function getPlaceName(lat, lon) {
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`);
  const data = await res.json();
  return data.display_name || "";
}

// Map click
map.on("click", async (e) => {
  const { lat, lng } = e.latlng;
  if (marker) marker.remove();
  marker = L.marker([lat, lng]).addTo(map);
  const placeName = await getPlaceName(lat, lng);
  getWeather(lat, lng, placeName);
});

// Search locations
async function searchPlaces(query) {
  const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
  return await res.json();
}

// Input suggestions
searchInput.addEventListener("input", async () => {
  const query = searchInput.value.trim();
  if (!query) {
    suggestions.classList.add("hidden");
    return;
  }
  const data = await searchPlaces(query);
  suggestions.innerHTML = "";
  data.slice(0, 5).forEach(place => {
    const li = document.createElement("li");
    li.textContent = place.display_name;
    li.className = "p-2 hover:bg-gray-200 cursor-pointer";
    li.onmousedown = () => {
      map.setView([place.lat, place.lon], 10);
      if (marker) marker.remove();
      marker = L.marker([place.lat, place.lon]).addTo(map);
      getWeather(place.lat, place.lon, place.display_name);
      suggestions.classList.add("hidden");
    };
    suggestions.appendChild(li);
  });
  data.length > 0 ? suggestions.classList.remove("hidden") : suggestions.classList.add("hidden");
});

// Search button click
searchBtn.addEventListener("click", async () => {
  const query = searchInput.value.trim();
  if (!query) return;
  const data = await searchPlaces(query);
  if (data.length > 0) {
    const place = data[0];
    map.setView([place.lat, place.lon], 10);
    if (marker) marker.remove();
    marker = L.marker([place.lat, place.lon]).addTo(map);
    getWeather(place.lat, place.lon, place.display_name);
    suggestions.classList.add("hidden");
  }
});

// Enter key search
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    searchBtn.click();
  }
});

// Click outside closes suggestions
document.addEventListener("click", (e) => {
  if (!e.target.closest("#searchInput") && !e.target.closest("#suggestions")) {
    suggestions.classList.add("hidden");
  }
});

// Detect current location on load
window.onload = () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      map.setView([lat, lon], 10);
      if (marker) marker.remove();
      marker = L.marker([lat, lon]).addTo(map);
      const placeName = await getPlaceName(lat, lon);
      getWeather(lat, lon, placeName);
    }, () => {
      console.warn("Location access denied.");
    });
  }
};

// Adjust padding when resizing
window.addEventListener("resize", adjustMapPadding);
