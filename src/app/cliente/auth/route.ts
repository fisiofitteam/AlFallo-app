/**
 * Alias de autenticación de atletas dentro del prefijo /cliente.
 *
 * Capacitor carga una URL remota cuyo prefijo es /cliente. Cuando el formulario
 * hacía POST a /api/cliente/login, WKWebView consideraba el salto fuera de la
 * app y abría Safari (pantalla blanca tras introducir credenciales).
 *
 * Mantener POST y el redirect 303 bajo /cliente permite usar el mismo login
 * incluso sin JavaScript y sin salir del contenedor nativo.
 */
export { POST } from "@/app/api/cliente/login/route";
