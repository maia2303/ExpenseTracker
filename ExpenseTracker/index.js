import { registerRootComponent } from 'expo';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);

// es el punto de entrada de la aplicacion. importa el componente raiz app desde app.js y usa registerComponent de expo Go como en una compilacion nativa. 
// index.js indica la aplicacion: app.js organiza su contenido principañ.