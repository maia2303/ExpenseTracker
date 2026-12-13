
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, {
  input: "./global.css",
});

/** configura metro, la herramienta que expo usa para preprar y entregar el codigo javaScript a la app.  */