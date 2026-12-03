import { supabase, limpiarSesionPersistida } from "../constants/supabase";

export class SupabaseAuthRepository {
  crearUsuario(authUser, profile = {}) {
    return {
      id: authUser.id,
      email: authUser.email ?? "",
      nombre: profile.nombre ?? authUser.user_metadata?.nombre ?? "",
      distrito: profile.distrito ?? null,
      circunscripcion: profile.circunscripcion ?? null,
      pais: profile.pais,
    };
  }

  async obtenerPerfil(userId) {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, nombre, distrito, circunscripcion, pais")
      .eq("id", userId)
      .single();

    if (error) throw error;

    return data;
  }

  async existeRut(rut) {
    const { data, error } = await supabase.rpc("existe_rut", {
      p_rut: rut.trim(),
    });

    if (error) throw error;

    return data === true;
  }

  async register(payload) {
    const { email, password, ...profileData } = payload;

    const rutExiste = await this.existeRut(profileData.rut);

    if (rutExiste) {
      throw new Error("RUT_ALREADY_EXISTS");
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: profileData,
      },
    });

    if (error) throw error;
    if (!data.user) throw new Error("Usuario no creado");

    if (!data.session) {
      return { requiresEmailConfirmation: true, user: null };
    }

    if (!data.session.user || data.session.user.id !== data.user.id ) {
      throw new Error("Sesion de registro invalida");
    }

    return {
      requiresEmailConfirmation: false,
      user: this.crearUsuario(data.user, {
          nombre: profileData.nombre,
          distrito: null,
          circunscripcion: null,
          pais: profileData.pais,
      }),
    };
  }

  async login(payload) {

    const { email, password } = payload;

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    if (!data.user) throw new Error("Error en login");

    const profile = await this.obtenerPerfil(data.user.id);

    return this.crearUsuario(data.user, profile);
  }

  async confirmarCorreo(email, token){
    const {data, error} = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: "email"
    })

    if (error) throw error;

    if (!data.session?.user) throw new Error("No se obtuvo una sesion valida");
    const profile = await this.obtenerPerfil(data.session.user.id);
    return this.crearUsuario(data.session.user, profile);
  }

  async reenviarConfirmacion(email){
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim().toLowerCase()
    });
    if (error) throw error;
  }

  async eliminarCuenta(password) {
    const {data, error} = await supabase.functions.invoke("eliminar-cuenta", {
      body: { password }
    });

    if (error) {
      let mensaje = "No se pudo completar la eliminacion";
      if (error.context && typeof error.context.json === "function") {
        try {
          const response = await error.context.json();

          if (typeof response.error === "string") mensaje = response.error;
        } catch (error) {
          
        }

      }

      throw new Error(mensaje);

    }
    if (data?.deleted !== true){
      throw new Error("No se pudo confirmar el resultado de la eliminación")
    }

  }

  async limpiarSesion() {

    try {
      await supabase.auth.signOut({ scope: "local"});
    } catch (error) {
      
    } finally {
      await limpiarSesionPersistida();
      console.log('sesion perisistida eliminada')
    }
    
  }

  async getCurrentUser() {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session?.user) {
      return null;
    }

    const profile = await this.obtenerPerfil(session.user.id);

    return this.crearUsuario(session.user, profile);
  }

  onAuthStateChange(callback){
    return supabase.auth.onAuthStateChange(callback).data.subscription;
  }

  async logout() {
    const esSesionAusente = (error) =>
      error?.name === "AuthSessionMissingError" ||
      error?.message === "Auth session missing!";

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      if (esSesionAusente(sessionError)) return;

      throw sessionError;
    }

    if (!session) {
      return;
    }

    const { error } = await supabase.auth.signOut();

    if (error && !esSesionAusente(error)) {
      throw error;
    }
  }
}
