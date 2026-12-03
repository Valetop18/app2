import React, { useState, useEffect, useRef } from "react";
import {Text, TextInput, Button, StyleSheet, KeyboardAvoidingView, ScrollView, Platform} from "react-native";
import { useAuth } from "../context/AuthContext";
import {COLORS} from "../constants/colors"

export default function ConfirmarCorreo( {route, navigation }) {

    const email = route.params?.email ?? "valetop.18@gmail.com";
    const { confirmarCorreo, reenviarConfirmacion } = useAuth();
    const [codigo, setCodigo] = useState("");
    const [accion, setAccion] = useState(null);

    const ocupado = accion !== null;
    const solicitudEnCurso = useRef(false);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [segundos, setSegundos] = useState(0);
    const proximoReenvio = useRef(0);

    const puedeConfirmar = !!email && !ocupado && /^\d{6,10}$/.test(codigo.trim());

    useEffect( () => {
        if (segundos === 0) return;

        const timer = setInterval(() => {
            setSegundos( Math.max( Math.ceil((proximoReenvio.current - Date.now()) / 1000  ))) 
        }, 1000);

        return () => clearInterval(timer);

    }, [segundos] )

    async function confirmar() {

        if (!puedeConfirmar || solicitudEnCurso.current) return;

        solicitudEnCurso.current = true;
        setAccion("confirmar")
        setError("");
        setMensaje("");

        try {
            await confirmarCorreo(email, codigo);
        } catch (error) {
            console.log(error);
            setError( error.status === 429
                ? "Demasiados intentos. Espera antes de volver a probar."
                : "No se pudo confirmar. Si venció pulsa reenviar código"
            )            
        } finally {
            solicitudEnCurso.current = false;
            setAccion(null);
        } 
        
    }

    async function reenviar() {

        if (!email || solicitudEnCurso.current || Date.now() < proximoReenvio.current) return;

        solicitudEnCurso.current = true;
        setAccion("reenviar");
        setError("");
        setMensaje("");

        proximoReenvio.current = Date.now() + 60_000;
        setSegundos(60);

        try {
            await reenviarConfirmacion(email);
            setCodigo("");
            setMensaje("Si tu correo está pendiente de confirmación, recibirás un codigo")
        } catch (error) {
            setError( error.status === 429
                ? "Demasiados intentos. Espera antes de volver a probar."
                : "No se pudo confirmar. Si venció pulsa reenviar código"
            )   
        } finally{
            solicitudEnCurso.current = false;
            setAccion(null);
        }

        
    }

    return (
        <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : "height"}>
            
            <ScrollView contentContainerStyle={styles.content}  keyboardShouldPersistTaps="handled">

                <Text>Confirma tu correo</Text>
                <Text>Ingresa el código enviado a {email}</Text>

                <TextInput
                    style={styles.input}
                    accessibilityLabel="Codigo de confirmacion"
                    placeholder="Código del correo"
                    value={codigo}
                    onChangeText={(text) => setCodigo(text.replace(/\D/g, ""))}
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoComplete="one-time-code"
                    maxLength={10}
                    editable={!ocupado}
                
                />

                {!!error && <Text>{error}</Text> }
                {!!mensaje && <Text>{mensaje}</Text> }


                <Button
                    title={accion === "confirmar" ? "Confirmando..." : "Confirmar Correo"}
                    color={COLORS.greenM}
                    disabled={!puedeConfirmar}
                    onPress={confirmar}
                />

                <Button
                    title={accion === "reenviar" ? "Reenviando..." : segundos > 0 ? `Reenviar codigo en ${segundos} s` : "Reenviar Código"}
                    color={COLORS.greenM}
                    disabled={ocupado || !email || segundos > 0 }
                    onPress={reenviar}
                />

                <Button
                    title={"Volver al registro"}
                    color={COLORS.greenM}
                    disabled={ocupado}
                    onPress={() => navigation.navigate("Registro")}
                />
            </ScrollView>
        </KeyboardAvoidingView>
    )
}

const styles = StyleSheet.create({
    page: { flex: 1, backgroundColor: COLORS.back },
    content: { flexGrow: 1, justifyContent: "center", padding: 28, gap: 20},
    input: {borderWidth: 1, borderColor: COLORS.grey, borderRadius: 6, padding: 12, fontSize: 20}
})


