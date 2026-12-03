import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  ScrollView,
  Modal,
  Alert
} from "react-native";
import Input from "../components/input";
import { COLORS } from "../constants/colors";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useNavigation } from "@react-navigation/native";
import SelectorRegistro from "../components/SelectorRegistro";
import { useAuth } from "../context/AuthContext";
import {
  responsiveWidthScale,
  responsiveHeightScale,
} from "../utils/responsive";
import { Calendar, LocaleConfig } from "react-native-calendars";
import MonthYearPickerModal, {
  MESES,
} from "../components/MonthYearPickerModal";
import { FONTS } from "../constants/fonts";

LocaleConfig.locales.es = {
  monthNames: [
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ],
  monthNamesShort: [
    "Ene.",
    "Feb.",
    "Mar.",
    "Abr.",
    "May.",
    "Jun.",
    "Jul.",
    "Ago.",
    "Sept.",
    "Oct.",
    "Nov.",
    "Dic.",
  ],
  dayNames: [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ],
  dayNamesShort: ["Dom.", "Lun.", "Mar.", "Mié.", "Jue.", "Vie.", "Sáb."],
  today: "Hoy",
};

LocaleConfig.defaultLocale = "es";

const CampoRegistro = ({ label, children, error }) => {
  return (
    <View style={styles.containerCampo}>
      <View style={styles.textoCampo}>
        <Text style={styles.label}>{label}</Text>
      </View>

      <View style={styles.inputCampo}>{children}</View>

      <View style={styles.errorContainer}>
        {error ? <Text style={styles.inputErrors}>{error}</Text> : null}
      </View>
    </View>
  );
};

const Registro = () => {
  const { register } = useAuth();

  const [date, setDate] = useState(null);
  const [calendarVisible, setCalendarVisible] = useState(false);

  const [selectorMesAnioVisible, setSelectorMesAnioVisible] = useState(false);

  const [mesCalendario, setMesCalendario] = useState(1);

  const [anioCalendario, setAnioCalendario] = useState(1990);

  const [fechaCalendario, setFechaCalendario] = useState("1990-01-01");

  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [nombre, setNombre] = useState("");
  const [genero, setGenero] = useState("");
  const [pais, setPais] = useState("");
  const [rut, setRut] = useState("");

  const [errores, setErrores] = useState({});
  const [registrando, setRegistrando] = useState(false);

  const navigation = useNavigation();

  const [scrollKey, setScrollKey] = useState(0);

useEffect(() => {
  if (Platform.OS !== "android") {
    return;
  }

  const keyboardHideListener = Keyboard.addListener(
    "keyboardDidHide",
    () => {
      setScrollKey((currentKey) => currentKey + 1);
    },
  );

  return () => keyboardHideListener.remove();
}, []);

  const formatearFechaLocal = (fecha) => {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, "0");
    const day = String(fecha.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const aceptarMesAnio = (nuevoMes, nuevoAnio) => {
    setMesCalendario(nuevoMes);
    setAnioCalendario(nuevoAnio);

    setFechaCalendario(`${nuevoAnio}-${String(nuevoMes).padStart(2, "0")}-01`);

    setSelectorMesAnioVisible(false);
  };

  const obtenerFechaMaximaNacimiento = () => {
    const fechaMaxima = new Date();

    fechaMaxima.setMonth(fechaMaxima.getMonth() - 6);

    return fechaMaxima;
  };

  const seleccionarFechaNacimiento = (dia) => {
    const [year, month, day] = dia.dateString.split("-").map(Number);

    const nuevaFecha = new Date(year, month - 1, day);

    setDate(nuevaFecha);

    setMesCalendario(month);
    setAnioCalendario(year);

    setFechaCalendario(`${year}-${String(month).padStart(2, "0")}-01`);

    setCalendarVisible(false);

    if (errores.fechaNacimiento) {
      setErrores((erroresActuales) => ({
        ...erroresActuales,
        fechaNacimiento: false,
      }));
    }
  };

  const fechaSeleccionada = date ? formatearFechaLocal(date) : undefined;

  const fechaMaximaNacimiento = formatearFechaLocal(
    obtenerFechaMaximaNacimiento(),
  );

  const validarFecha = () => {
    if (!date) return false;

    const fechaMaximaNacimiento = obtenerFechaMaximaNacimiento();

    return date <= fechaMaximaNacimiento;
  };

  const validarRut = (rut = "") => {
    const rutLimpio = rut
      .trim()
      .replace(/\./g, "")
      .replace(/-/g, "")
      .toUpperCase();

    if (rutLimpio.length < 8) {
      return false;
    }

    const cuerpo = rutLimpio.slice(0, -1);
    const dv = rutLimpio.slice(-1);

    if (!/^\d+$/.test(cuerpo)) {
      return false;
    }

    if (!/^[0-9K]$/.test(dv)) {
      return false;
    }

    let suma = 0;
    let multiplo = 2;

    for (let i = cuerpo.length - 1; i >= 0; i--) {
      suma += Number(cuerpo[i]) * multiplo;
      multiplo = multiplo < 7 ? multiplo + 1 : 2;
    }

    const resultado = 11 - (suma % 11);

    const dvEsperado =
      resultado === 11 ? "0" : resultado === 10 ? "K" : resultado.toString();

    return dv === dvEsperado;
  };

  const validarEmail = (correo = "") => {
    const email = correo.trim().toLowerCase();

    const partes = email.split("@");

    if (partes.length !== 2) return false;

    if (partes[0].length < 3) return false;

    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return regex.test(email);
  };

  const validarPassword = (password = "") => {
    const regex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;

    return regex.test(password);
  };

  const validarCampos = () => {
    const nuevosErrores = {};

    try {
      if (nombre?.trim().length < 2) {
        nuevosErrores.nombre = true;
      }

      if (!validarFecha()) {
        nuevosErrores.fechaNacimiento = true;
      }

      if (genero?.trim() === "") {
        nuevosErrores.genero = true;
      }

      if (pais?.trim() === "") {
        nuevosErrores.pais = true;
      }

      if (rut?.trim() === "") {
        nuevosErrores.rut = "Introduce un RUT válido";
      } else if (pais === "Chile" && !validarRut(rut)) {
        nuevosErrores.rut = "Introduce un RUT válido";
      } else if (pais === "Extranjero" && rut.trim().length < 3) {
        nuevosErrores.rut = "Introduce un documento válido";
      }

      if (!validarEmail(email)) {
        nuevosErrores.email = "Correo electrónico inválido";
      }

      // ==============================================
      // VALIDACIÓN DE CONTRASEÑA (ACTIVAR EN PRODUCCIÓN)
      // ==============================================
      //
      // const resultadoPassword = onHandleValidationPassword(pass);
      //
      // if (!resultadoPassword.isValid) {
      //   nuevosErrores.password = true;
      // }

      if (pass !== confirmPass) {
        nuevosErrores.confirmPass = true;
      }
    } catch (error) {
      console.error("Error al validar los campos:", error);
      return false;
    }

    setErrores(nuevosErrores);

    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSignUp = async () => {
    const camposValidos = validarCampos();

    if (!camposValidos) {
      return;
    }

    if (registrando) {
      return;
    }

    setRegistrando(true);

    try {
      const fechaFormateada = formatearFechaLocal(date);

      const payload = {
        email: email.trim().toLowerCase(),
        password: pass,
        nombre: nombre.trim(),
        fecha_nacimiento: fechaFormateada,
        genero,
        pais,
        rut: rut.trim(),
      };

      const resultadoRegistro = await register(payload);

      if (resultadoRegistro === "EMAIL_CONFIRMATION_REQUIRED") {
        navigation.replace("ConfirmarCorreo", { email: payload.email} );
      }

      if (resultadoRegistro === "AUTH_RATE_LIMIT") {
        Alert.alert("Intentalo mas tarde", "Se alcanzó el limite de solicitudes")
      }

      if (resultadoRegistro === "EMAIL_NOT_AUTHORIZED") {
        Alert.alert("Correo no autorizado para pruebas", "Solo correos del proyecto de supabase")
      }

      if (resultadoRegistro === "RUT_ALREADY_EXISTS") {
        setErrores((erroresActuales) => ({
          ...erroresActuales,
          rut: "Este RUT ya se encuentra registrado.",
        }));

        return;
      }

      if (resultadoRegistro === "EMAIL_ALREADY_EXISTS") {
        setErrores((erroresActuales) => ({
          ...erroresActuales,
          email: "Este correo electrónico ya se encuentra registrado.",
        }));

        return;
      }

      if (!resultadoRegistro) {
        return;
      }
    } finally {
      setRegistrando(false);
    }
  };

  const onLogInHandler = () => {
    navigation.navigate("Login");
  };

  const displayDate = () => {
    if (!date) {
      return "Selecciona una fecha";
    }

    const opciones = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    };

    return date.toLocaleDateString("es-ES", opciones);
  };

  return (
    <KeyboardAvoidingView
  key={Platform.OS === "android" ? scrollKey : "registro-ios"}
  behavior={Platform.OS === "ios" ? "padding" : "height"}
  style={styles.keyboardContainer}
>
      <Modal
        visible={calendarVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCalendarVisible(false)}
      >
        <View style={styles.calendarOverlay}>
          <View style={styles.calendarContainer}>
            <View style={styles.calendarHeader}>
              <Text style={styles.calendarTitle}>
                Selecciona tu fecha de nacimiento
              </Text>

              <TouchableOpacity
                onPress={() => setCalendarVisible(false)}
                hitSlop={{
                  top: 10,
                  bottom: 10,
                  left: 10,
                  right: 10,
                }}
              >
                <Ionicons
                  name="close-circle"
                  size={responsiveWidthScale(22)}
                  color={COLORS.grey}
                />
              </TouchableOpacity>
            </View>
            <Calendar
              key={fechaCalendario}
              current={fechaCalendario}
              renderHeader={() => (
                <TouchableOpacity
                  style={styles.calendarMonthHeader}
                  onPress={() => setSelectorMesAnioVisible(true)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.calendarMonthHeaderText}>
                    {MESES[mesCalendario - 1].label} {anioCalendario}
                  </Text>

                  <Ionicons
                    name="chevron-down"
                    size={responsiveWidthScale(17)}
                    color={COLORS.greenM}
                  />
                </TouchableOpacity>
              )}
              firstDay={1}
              onMonthChange={(mes) => {
                setMesCalendario(mes.month);
                setAnioCalendario(mes.year);
                setFechaCalendario(mes.dateString);
              }}
              maxDate={fechaMaximaNacimiento}
              onDayPress={seleccionarFechaNacimiento}
              dayComponent={({ date: calendarDate, state }) => {
                const seleccionado =
                  calendarDate.dateString === fechaSeleccionada;

                const deshabilitado = state === "disabled";

                return (
                  <TouchableOpacity
                    disabled={deshabilitado}
                    onPress={() => seleccionarFechaNacimiento(calendarDate)}
                    style={[
                      styles.calendarDay,
                      seleccionado && styles.calendarDaySelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.calendarDayText,
                        deshabilitado && styles.calendarDayTextDisabled,
                        seleccionado && styles.calendarDayTextSelected,
                      ]}
                    >
                      {calendarDate.day}
                    </Text>
                  </TouchableOpacity>
                );
              }}
              theme={{
                backgroundColor: COLORS.back,
                calendarBackground: COLORS.back,

                dayTextColor: COLORS.black,
                textDisabledColor: COLORS.grey,

                todayTextColor: COLORS.greenM,

                monthTextColor: COLORS.greenM,
                arrowColor: COLORS.greenM,

                textSectionTitleColor: COLORS.greyM,

                textDayFontFamily: FONTS.regular,
                textMonthFontFamily: FONTS.bold,
                textDayHeaderFontFamily: FONTS.bold,

                textDayFontSize: Math.max(11, responsiveWidthScale(14)),
                textMonthFontSize: Math.max(11, responsiveWidthScale(17)),
                textDayHeaderFontSize: Math.max(11, responsiveWidthScale(12)),
              }}
            />
          </View>
        </View><MonthYearPickerModal
          visible={selectorMesAnioVisible}
          month={mesCalendario}
          year={anioCalendario}
          onAccept={aceptarMesAnio}
          onClose={() => setSelectorMesAnioVisible(false)}
        />
      </Modal>



      <ScrollView
  style={styles.scrollView}
  contentContainerStyle={styles.container}
  keyboardShouldPersistTaps="handled"
  contentInsetAdjustmentBehavior="never"
  showsVerticalScrollIndicator={false}
>
        <View style={styles.containerTitle}>
          <Text style={styles.title}>Registro</Text>
          <Text style={styles.subtitle}>Crea tu cuenta</Text>
        </View>
        <View style={styles.containerlogin}>
          <CampoRegistro
            label="Nombre:"
            error={errores.nombre ? "Introduce un nombre válido" : null}
          >
            <View style={styles.contenidoInput}>
              <Input
                id="nombre"
                label="Usuario"
                setInput={setNombre}
                value={nombre}
                keyboardType="default"
                textAlign="left"
              />
            </View>
          </CampoRegistro>
          <CampoRegistro
            label="Fecha de Nacimiento:"
            error={
              errores.fechaNacimiento ? "Introduce una fecha válida" : null
            }
          >
            <TouchableOpacity
              style={styles.botonFecha}
              onPress={() => setCalendarVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.textoFechaContainer}>
                <Text
  style={[
    styles.textoFecha,
    !date && styles.textoFechaPlaceholder,
  ]}
  numberOfLines={1}
  maxFontSizeMultiplier={1}
>
  {displayDate()}
</Text>
              </View>

              <Ionicons
                name="calendar-outline"
                size={responsiveWidthScale(19)}
                color={COLORS.greenM}
              />
            </TouchableOpacity>
          </CampoRegistro>
          <CampoRegistro
            label="Género:"
            error={errores.genero ? "Selecciona un género" : null}
          >
            <SelectorRegistro
              value={genero}
              placeholder="Selecciona un género"
              title="Selecciona tu género"
              options={[
                { label: "Femenino", value: "Femenino" },
                { label: "Masculino", value: "Masculino" },
                { label: "LGTBIQ+", value: "LGTBIQ+" },
              ]}
              onChange={setGenero}
              inputFontFamily={FONTS.bold}
            />
          </CampoRegistro>
          <CampoRegistro
            label="Nacionalidad:"
            error={errores.pais ? "Introduce una nacionalidad" : null}
          >
            <SelectorRegistro
              value={pais}
              placeholder="Selecciona una nacionalidad"
              title="Selecciona tu nacionalidad"
              options={[
                { label: "Chile", value: "Chile" },
                { label: "Extranjero", value: "Extranjero" },
              ]}
              onChange={setPais}
              inputFontFamily={FONTS.bold}
            />
          </CampoRegistro>
          <CampoRegistro label="RUT:" error={errores.rut ?? null}>
            <View style={styles.contenidoInput}>
              <Input
                id="rut"
                label="Usuario"
                setInput={setRut}
                value={rut}
                keyboardType="default"
              />
            </View>
          </CampoRegistro>
          <CampoRegistro
            label="Correo electrónico:"
            error={errores.email ?? null}
          >
            <View style={styles.contenidoInput}>
              <Input
                id="email"
                label="Usuario"
                setInput={setEmail}
                value={email}
                keyboardType="email-address"
              />
            </View>
          </CampoRegistro>
          <CampoRegistro
            label="Contraseña:"
            error={
              errores.password
                ? "Debe tener al menos 8 caracteres, letras y números"
                : null
            }
          >
            <View style={styles.contenidoInput}>
              <Input
                id="password"
                label="Clave"
                minLength={8}
                secureTextEntry
                setInput={setPass}
                value={pass}
              />
            </View>
          </CampoRegistro>
          <CampoRegistro
            label="Confirmación Contraseña:"
            error={errores.confirmPass ? "Las contraseñas no coinciden" : null}
          >
            <View style={styles.contenidoInput}>
              <Input
                id="confirmPassword"
                label="Clave"
                minLength={8}
                secureTextEntry
                setInput={setConfirmPass}
                value={confirmPass}
              />
            </View>
          </CampoRegistro>
        </View>
        <View style={styles.boton}>
          <View style={styles.Ingresar}>
            <TouchableOpacity
              style={styles.buttonIngresar}
              activeOpacity={0.8}
              onPress={handleSignUp}
              disabled={registrando}
            >
              <Text style={styles.IngresarText}>
                {registrando ? "REGISTRANDO..." : "REGISTRAR"}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.Registro}>
            <View style={styles.crearCuenta}>
              <Text style={styles.labelcuenta}>Ya tienes cuenta?</Text>
            </View>
            <TouchableOpacity
              style={styles.buttonRegistro}
              activeOpacity={0.8}
              onPress={onLogInHandler}
            >
              <Text style={styles.RegistroText}>Ingresa Aquí</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default Registro;

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: COLORS.back,
  },
  container: {
    flexGrow: 1,
    paddingVertical: responsiveHeightScale(40),
    paddingHorizontal: "5%",
    backgroundColor: COLORS.back,
    alignContent: "center",
    justifyContent: "center",
  },
  scrollView: {
    flex: 1,
    backgroundColor: COLORS.back,
  },
  containerTitle: {
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: COLORS.greenM,
    fontSize: Math.max(11, responsiveWidthScale(32)),
    letterSpacing: responsiveWidthScale(2),
    fontFamily: FONTS.bold,
  },
  subtitle: {
    color: COLORS.grey,
    fontSize: Math.max(11, responsiveWidthScale(15)),
    fontFamily: FONTS.bold,
  },
  containerlogin: {
    alignSelf: "center",
    width: "100%",
    paddingTop: responsiveHeightScale(12),
  },
  boton: {
    paddingTop: responsiveHeightScale(40),
    alignSelf: "center",
    width: "100%",
  },
  Ingresar: {
    alignItems: "center",
    justifyContent: "center",
  },
  buttonIngresar: {
    backgroundColor: COLORS.greenM,
    width: "60%",
    justifyContent: "center",
    alignItems: "center",
    borderRadius: responsiveWidthScale(15),
    height: responsiveHeightScale(46),
  },
  IngresarText: {
    color: COLORS.back,
    fontFamily: FONTS.bold,
    fontSize: Math.max(11, responsiveWidthScale(16)),
    letterSpacing: responsiveWidthScale(1.6),
  },
  Registro: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignSelf: "center",
    width: "53%",
    marginTop: responsiveHeightScale(2),
  },
  buttonRegistro: {
    justifyContent: "center",
    alignItems: "center",
  },
  RegistroText: {
    color: COLORS.greenM,
    fontFamily: FONTS.bold,
    fontSize: Math.max(11, responsiveWidthScale(13)),
    textDecorationLine: "underline",
  },
  labelcuenta: {
    color: COLORS.black,
    fontSize: Math.max(11, responsiveWidthScale(14)),
    fontFamily: FONTS.regular,
  },
  crearCuenta: {
    justifyContent: "center",
    alignItems: "center",
  },
  containerCampo: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    height: responsiveHeightScale(80),
    width: "95%",
  },
  textoCampo: {
    width: "85%",
  },
  inputCampo: {
    backgroundColor: COLORS.verdeclaro,
    width: "92%",
    height: responsiveHeightScale(42),
    borderRadius: responsiveWidthScale(10),
    marginTop: responsiveHeightScale(4),
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  contenidoInput: {
    width: "90%",
  },
  calendarOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  botonFecha: {
    width: "100%",
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: responsiveWidthScale(12),
  },
  textoFecha: {
    color: COLORS.black,
    fontSize: Math.max(11, responsiveWidthScale(15)),
    fontFamily: FONTS.bold,
    includeFontPadding: false,
    paddingVertical: 0,
  },
  label: {
    color: COLORS.greenM,
    fontSize: Math.max(11, responsiveWidthScale(15)),
    fontFamily: FONTS.bold,
  },
  inputErrors: {
    color: COLORS.falso,
    textAlign: "center",
    fontFamily: FONTS.regular,
    fontSize: Math.max(11, responsiveWidthScale(12)),
    lineHeight: Math.max(11, responsiveHeightScale(14)),
  },
  errorContainer: {
    height: responsiveHeightScale(14),
    alignItems: "center",
    justifyContent: "center",
  },
  calendarContainer: {
    backgroundColor: COLORS.back,
    borderTopLeftRadius: responsiveWidthScale(16),
    borderTopRightRadius: responsiveWidthScale(16),
    paddingTop: responsiveHeightScale(14),
    paddingHorizontal: responsiveWidthScale(12),
    paddingBottom: responsiveHeightScale(22),
  },
  calendarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: responsiveWidthScale(10),
    marginBottom: responsiveHeightScale(4),
  },
  calendarTitle: {
    color: COLORS.greenM,
    fontSize: Math.max(11, responsiveWidthScale(17)),
    fontFamily: FONTS.bold,
  },
  calendarDay: {
    width: responsiveWidthScale(31),
    height: responsiveWidthScale(31),
    borderRadius: responsiveWidthScale(16),
    justifyContent: "center",
    alignItems: "center",
  },
  calendarDaySelected: {
    backgroundColor: COLORS.greenM,
  },
  calendarDayText: {
    color: COLORS.black,
    fontSize: Math.max(11, responsiveWidthScale(14)),
    fontFamily: FONTS.regular,
  },
  calendarDayTextDisabled: {
    color: COLORS.grey,
  },

  calendarDayTextSelected: {
    color: COLORS.back,
    fontFamily: FONTS.bold,
  },
  calendarMonthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: responsiveWidthScale(8),
    paddingVertical: responsiveHeightScale(4),
  },
  calendarMonthHeaderText: {
    color: COLORS.greenM,
    fontSize: Math.max(11, responsiveWidthScale(17)),
    fontFamily: FONTS.bold,
    marginRight: responsiveWidthScale(4),
  },
  textoFechaContainer: {
    flex: 1,
    height: "100%",
    justifyContent: "center",
    marginRight: responsiveWidthScale(8),
  },
  inputTextBold: {
    fontFamily: FONTS.bold,
  },
  textoFechaPlaceholder: {
  color: COLORS.grey,
},
});
