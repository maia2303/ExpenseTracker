
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
  };
};
 
/** configura babel, una herramienta que transforma el codigo de javaScript y JSX de la app para que Expo y react native piedan procesarlo.
 * en este proyecto le indica que use la configuracion de Expo y NativeWind. asi puede procesar la sintaxis de la app y las clases de estilos nativeWind. 
 * 
 */