import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Login from "../screens/login";
import Registro from "../screens/registro";
import ConfirmarCorreo from "../screens/confirmarCorreo";

const Stack = createNativeStackNavigator();

export function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="Login"
        component={Login}
        options={{ title: "Login" }}
      />

      <Stack.Screen
        name="Registro"
        component={Registro}
      />

      <Stack.Screen
        name="ConfirmarCorreo"
        component={ConfirmarCorreo}
      />
    </Stack.Navigator>
  );
}