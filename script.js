const apiKey = "f01f365b8edb0d4d57867ed29cff4c43";
const weatherInfo = document.getElementById("weather-info");
const errorMessage = document.getElementById("error-message");
const loader = document.getElementById("loader");
const forecastContainer = document.getElementById("forecast");

// Initialize Map
let map = L.map("map").setView([20, 77], 5);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);

// Search weather
async function getWeather() {
  const city = document.getElementById("city-input").value.trim();
  if (!city) return showError("Please enter a city name!");
  fetchWeather(`q=${city}`);
}

// When user clicks on the map
map.on("click", function (e) {
  let lat = e.latlng.lat;
  let lon = e.latlng.lng;

  // Fetch weather data for clicked location
  fetch(
    `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
  )
    .then((response) => response.json())
    .then((data) => {
      if (data.cod === 200) {
        weatherInfo.innerHTML = `
                <h2>${data.name}, ${data.sys.country}</h2>
                <p>Temperature: ${data.main.temp}°C</p>
                <p>Weather: ${data.weather[0].description}</p>
                <p>Humidity: ${data.main.humidity}%</p>
                <p>Wind Speed: ${data.wind.speed} m/s</p>
            `;
        weatherInfo.classList.remove("hidden");

        // Add a marker on clicked point
        L.marker([lat, lon])
          .addTo(map)
          .bindPopup(`${data.name} - ${data.main.temp}°C`)
          .openPopup();
      } else {
        weatherInfo.innerHTML = `<p class="text-red-500 font-semibold">Weather details not found.</p>`;
      }
    })
    .catch((error) => {
      console.error(error);
      weatherInfo.innerHTML = `<p class="text-red-500 font-semibold">Failed to fetch data.</p>`;
    });
});

// Fetch weather & forecast
async function fetchWeather(query) {
  loader.classList.remove("hidden");
  weatherInfo.classList.add("hidden");
  errorMessage.innerText = "";
  forecastContainer.innerHTML = "";

  try {
    let res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?${query}&appid=${apiKey}&units=metric`
    );

    // If city not found, try similar matches
    if (!res.ok) {
      const cityName = query.replace("q=", "");
      const findRes = await fetch(
        `https://api.openweathermap.org/data/2.5/find?q=${cityName}&type=like&appid=${apiKey}&units=metric`
      );
      const findData = await findRes.json();

      if (findData.count > 0) {
        const bestMatch = findData.list[0];
        return fetchWeather(
          `lat=${bestMatch.coord.lat}&lon=${bestMatch.coord.lon}`
        );
      } else {
        throw new Error("City not found! Please check spelling.");
      }
    }

    const data = await res.json();
    displayWeather(data);
    fetchForecast(data.coord.lat, data.coord.lon);
  } catch (err) {
    showError(err.message);
  } finally {
    loader.classList.add("hidden");
  }
}

// Display current weather
function displayWeather(data) {
  document.getElementById("city-name").innerText = data.name;
  document.getElementById("temperature").innerText = `🌡 Temp: ${data.main.temp}°C`;
  document.getElementById(
    "feels-like"
  ).innerText = `🤔 Feels like: ${data.main.feels_like}°C`;
  document.getElementById(
    "humidity"
  ).innerText = `💧 Humidity: ${data.main.humidity}%`;
  document.getElementById("wind").innerText = `💨 Wind: ${data.wind.speed} m/s`;
  document.getElementById(
    "description"
  ).innerText = `🌤 ${data.weather[0].description}`;
  document.getElementById(
    "sunrise"
  ).innerText = `🌅 Sunrise: ${new Date(
    data.sys.sunrise * 1000
  ).toLocaleTimeString()}`;
  document.getElementById(
    "sunset"
  ).innerText = `🌇 Sunset: ${new Date(
    data.sys.sunset * 1000
  ).toLocaleTimeString()}`;
  document.getElementById(
    "weather-icon"
  ).src = `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`;

  weatherInfo.classList.remove("hidden");

  map.setView([data.coord.lat, data.coord.lon], 10);
  L.marker([data.coord.lat, data.coord.lon])
    .addTo(map)
    .bindPopup(
      `<b>${data.name}</b><br>${data.main.temp}°C<br>${data.weather[0].description}`
    )
    .openPopup();
}

// Fetch 5-day forecast
async function fetchForecast(lat, lon) {
  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`
    );
    const data = await res.json();

    const dailyData = data.list.filter((item) =>
      item.dt_txt.includes("12:00:00")
    );

    dailyData.forEach((day) => {
      const card = document.createElement("div");
      card.classList.add(
        "min-w-[100px]",
        "bg-white",
        "bg-opacity-20",
        "backdrop-blur-md",
        "rounded-lg",
        "p-2",
        "text-center",
        "shadow-md",
        "flex-shrink-0",
        "select-none"
      );
      card.innerHTML = `
            <p>${new Date(day.dt_txt).toLocaleDateString()}</p>
            <img src="https://openweathermap.org/img/wn/${day.weather[0].icon}.png" class="mx-auto" alt="Icon"/>
            <p>${day.main.temp}°C</p>
            <p>${day.weather[0].main}</p>
        `;
      forecastContainer.appendChild(card);
    });
  } catch {
    showError("Error fetching forecast.");
  }
}

// Error display
function showError(msg) {
  errorMessage.innerText = msg;
  weatherInfo.classList.add("hidden");
}

// Get current location
document.getElementById("location-btn").addEventListener("click", () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        fetchWeather(`lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`),
      () => showError("Location access denied!")
    );
  } else {
    showError("Geolocation not supported!");
  }
});
