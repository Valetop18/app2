import React, {useState, useRef} from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, TextInput } from "react-native";
import { COLORS } from "../constants/colors";
import { useAuth } from "../context/AuthContext";


export default function EliminarCuenta({ navigation }) {

    const { eliminarCuenta } = useAuth();
    const [password, setPassword] = useState("");
    const [eliminando, setEliminando] = useState(false);
    const [error, setError] = useState("");
    const solicitudEnCurso = useRef(false);

    async function ejecutarEliminacion() {

        if (!password || solicitudEnCurso.current) return;
        solicitudEnCurso.current = true;
        setError("");
        setEliminando(true);

        try {
            const resultado = await eliminarCuenta(password);
            setPassword("");
            Alert.alert("Tu cuenta fue eliminada", resultado.limpiezaPendiente
                ? "Tu cuenta fue eliminada. No pudimos completar la limpieza de este dispositivo, puedes borrar los datos desde los ajustes del sistema"
                : "Tu cuenta y los datos asociados fueron eliminados");
        } catch (error) {
            console.log(error);
            setPassword("")
            setError( error.message || "No se pudo eliminar tu cuenta")            
        } finally {
            solicitudEnCurso.current = false;
            setEliminando(false);
        } 

    }

    //ultima confirmacion del usuario para eliminar
    function solicitarEliminacion() {
        if (!password || solicitudEnCurso.current) return;
        Alert.alert("Eliminar cuenta permanentemente?",
            "Se borrarán tu cuenta y los datos asociados. Esta acción no se puede deshacer.",
            [
                {text: "Cancelar", style: "cancel"},
                {text: "Eliminar cuenta", style: "destructive", onPress: ejecutarEliminacion}

            ]
        )

    }

    return (

        <View style={styles.page}>

            <ScrollView>

                <Pressable accessibilityRole="button" onPress={ () => navigation.goBack()} disabled={eliminando} >
                    <Text>Volver</Text>
                </Pressable>

                <Text>Eliminar mi cuenta</Text>

                <Text>Al eliminar tu cuenta, se borrarán de forma permanente: </Text>

                <View>
                    <Text>Tu perfil y ubicacion electoral</Text>
                    <Text>Tus intereses y preferencias de partidos</Text>
                    <Text>Tus reacciones</Text>
                </View>

                <Text>Esta acción no se puede deshacer</Text>
                <Text>Para confirmar tu identidad, ingresa tu contraseña actual</Text>
                <TextInput
                    style={styles.input}
                    accessibilityLabel="Contraseña actual"
                    placeholder="Contraseña actual"
                    secureTextEntry
                    textContentType="password"
                    autoComplete="current-password"
                    value={password}
                    onChangeText={setPassword}
                    keyboardType="number-pad"
                    maxLength={10}
                    editable={!eliminando}
                
                />

                {!!error && <Text>{error}</Text> }


                <Pressable accessibilityRole="button" onPress={solicitarEliminacion} disabled= {eliminando || !password} >
                    <Text>{eliminando ? "Eliminando..." : "Eliminar mi cuenta"}</Text>
                </Pressable>
                
            </ScrollView>



        </View>



    
    )

}

const styles = StyleSheet.create({
    page: {flex: 1, backgroundColor: COLORS.back }
})