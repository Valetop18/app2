import { createContext, useContext, useEffect, useState } from "react";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { SupabaseAuthRepository } from "../infrastructure/SupabaseAuthRepository";
import { unregisterCurrentDeviceForPushNotifications } from "../infrastructure/pushNotifications";

const USER_PROFILE_KEY = "@userProfile";

const AuthContext = createContext({
  user: null,
  authError: false,
  loading: true,
  tipoAuth: null,

  register: async () => false,
  login: async () => false,

  confirmarCorreo: async () => false,
  reenviarConfirmacion: async () => {},

  logout: async () => {},
  eliminarCuenta: async () => {},
  actualizarUsuario: async () => {},

  setTipoAuth: () => {},

  // Compatibilidad temporal
  setUser: () => {},
  distrito: "",
  setDistrito: () => {},

  authRepo: null,
});

const authRepo = new SupabaseAuthRepository();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tipoAuth, setTipoAuth] = useState(null);

  /**
   * Guarda solamente el perfil normalizado de la aplicación.
   *
   * No guarda access_token, refresh_token ni el objeto completo
   * entregado por Supabase.
   */
  async function guardarPerfil(usuario) {
    if (!usuario) {
      await AsyncStorage.removeItem(USER_PROFILE_KEY);
      return;
    }

    await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(usuario));
  }

  async function eliminarPerfilGuardado() {
    await AsyncStorage.removeItem(USER_PROFILE_KEY);
  }

  /**
   * Restaura el usuario cuando se abre la aplicación.
   *
   * 1. Revisa si existe userProfile.
   * 2. Valida la sesión real de Supabase.
   * 3. Consulta el perfil actualizado.
   * 4. Sincroniza AuthContext y AsyncStorage.
   */
  useEffect(() => {
    let componenteActivo = true;
    let sesionCerrada = false;

    const subscription = authRepo.onAuthStateChange( (event) => {
      if (!componenteActivo || event !== "SIGNED_OUT") return;

        sesionCerrada = true;
        setUser(null);
        setTipoAuth(null);
        setLoading(false);
        setAuthError(false);
        eliminarPerfilGuardado().catch(console.error);
    })

    async function restaurarSesion() {
      try {
        const usuarioActual = await authRepo.getCurrentUser();

        if (!componenteActivo || sesionCerrada) return;
        // Supabase y profiles son la fuente actualizada.
        await guardarPerfil(usuarioActual);
        if (!componenteActivo || sesionCerrada) return;
        setUser(usuarioActual);
        setTipoAuth( usuarioActual ? "login" : null);
      } catch (error) {
        console.error("Error al restaurar la sesión:", error);
        if (componenteActivo && !sesionCerrada) setAuthError(true);
      } finally {
        if (componenteActivo) setLoading(false);
        
      }
    }

    restaurarSesion();

    return () => {
      componenteActivo = false;
      subscription.unsubscribe();
    };
  }, []);

  async function register(payload) {
    try {
      setAuthError(false);

      const resultado = await authRepo.register(payload);

      if (resultado.requiresEmailConfirmation) {
        setUser(null);
        setTipoAuth(null);
        await eliminarPerfilGuardado();
        return "EMAIL_CONFIRMATION_REQUIRED";
      }

      const usuarioRegistrado = resultado.user;

      await guardarPerfil(usuarioRegistrado);

      setUser(usuarioRegistrado);
      setTipoAuth("register");

      return true;
    } catch (error) {
      console.error("Error al registrar usuario:", error);

      if (error.status === 429) return "AUTH_RATE_LIMIT";

      if (error.code === "email_address_not_authorized") return "EMAIL_NOT_AUTHORIZED";

      if (error.message === "RUT_ALREADY_EXISTS") {
        return "RUT_ALREADY_EXISTS";
      }

      if (
        error.message === "User already registered" ||
        error.code === "user_already_exists"
      ) {
        return "EMAIL_ALREADY_EXISTS";
      }

      setAuthError(true);
      return false;
    }
  }
  async function login(payload) {
    try {
      setAuthError(false);

      const usuarioAutenticado = await authRepo.login(payload);

      await guardarPerfil(usuarioAutenticado);

      setUser(usuarioAutenticado);
      setTipoAuth("login");

      return true;
    } catch (error) {
      console.error("Error al iniciar sesión:", error);

      if (error.code === "email_not_confirmed"){
        return "EMAIL_CONFIRMATION_REQUIRED";
      }

      setAuthError(true);

      return false;
    }
  }

  async function confirmarCorreo(email, token) {
    try {
      const usuarioConfirmado = await authRepo.confirmarCorreo(email, token);
      console.log('usuario confirmado exitosamente')
      await guardarPerfil(usuarioConfirmado);
      console.log('perfil guardado')
      setAuthError(false);
      setUser(usuarioConfirmado);
      setTipoAuth("register");
    } catch (error) {
      console.log(error)
    }

  }

  async function reenviarConfirmacion(email) {
    await authRepo.reenviarConfirmacion(email);
  }

  /**
   * Actualiza el usuario de forma centralizada.
   *
   * Más adelante esta será la única forma permitida de modificar
   * el usuario desde las pantallas.
   */
  async function actualizarUsuario(datos) {
    if (!user) {
      console.warn(
        "No se puede actualizar el usuario porque no existe una sesión activa.",
      );

      return null;
    }

    const usuarioActualizado = {
      ...user,
      ...datos,
    };

    setUser(usuarioActualizado);
    await guardarPerfil(usuarioActualizado);

    return usuarioActualizado;
  }

  async function logout() {
    try {

      if (user?.id) {
        try {
          const pushResult = await unregisterCurrentDeviceForPushNotifications(user.id);
        } catch (error) {
          console.error("No se pudo desregistrar el dispositivo de notifiaciones: ", error)
        }
      }

      await authRepo.logout();
      setUser(null);
      setTipoAuth(null);
      setAuthError(false);
      await eliminarPerfilGuardado().catch(console.error)
    } catch (error) {
      console.error("Error al cerrar la sesión de Supabase:", error);
      throw error;
      
    } 
  }

  async function eliminarCuenta(password) {
    if (!user?.id) {
      const error = new Error("Vuelve a iniciar sesión");
      error.code = "AUTH_REQUIRED";
      throw error;
    }

    await authRepo.eliminarCuenta(password);

    const resultados = await Promise.allSettled([
      authRepo.limpiarSesion(),

      AsyncStorage.multiRemove([
        USER_PROFILE_KEY,
        "@pushRegistration",
        `@onboarding_nawi_v1_${user.id}`
      ])
    ]);

    setUser(null);
    setTipoAuth(null);
    setAuthError(false);

    return { limpiezaPendiente: resultados.some((resultado) => resultado.status === "rejected" ) };

  }

  /**
   * Compatibilidad temporal con las pantallas antiguas.
   *
   * Ya no existe un estado independiente para distrito.
   * El valor siempre proviene de user.distrito.
   */

const paisNormalizado = user?.pais?.trim().toLowerCase() ?? "";
const esChileno = paisNormalizado === "chile";
const puedeInteractuar = esChileno;

  const distrito = user?.distrito ?? "";
  const circunscripcion = user?.circunscripcion ?? "";

  async function setDistrito(nuevoDistrito) {
    return actualizarUsuario({
      distrito: nuevoDistrito,
    });
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        esChileno,
        puedeInteractuar,
        authError,
        loading,
        tipoAuth,

        register,
        login,
        confirmarCorreo,
        reenviarConfirmacion,
        logout,
        eliminarCuenta,
        actualizarUsuario,

        setTipoAuth,
        authRepo,

        // Compatibilidad temporal
        setUser,
        distrito,
        setDistrito,
        circunscripcion,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider");
  }

  return context;
};
