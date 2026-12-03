import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from 'expo-secure-store';

const supabaseUrl = 'https://actpgswqzlepbudceaaa.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjdHBnc3dxemxlcGJ1ZGNlYWFhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc5MTkzNjUsImV4cCI6MjA4MzQ5NTM2NX0.x_3BL4XOFmSl_qXMGje3thKsxNnO29M-QNvxyrOhQgg';

const sessionStorage = {
    async getItem(key){
        await AsyncStorage.removeItem(key);
        return SecureStore.getItemAsync(key);
    },
    setItem: (key, value) => SecureStore.setItemAsync(key, value),
    removeItem: (key) => SecureStore.deleteItemAsync(key),
}

const sessionStorageKey = `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;

export async function limpiarSesionPersistida() {

    const keys = [ sessionStorageKey, `${sessionStorageKey}-code-verifier`, `${sessionStorageKey}-user` ];

    await Promise.all([
        ...keys.map((key) => SecureStore.deleteItemAsync(key) ),
        AsyncStorage.multiRemove(keys)
    ])

}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: sessionStorage,
        storageKey: sessionStorageKey,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
    }
});
