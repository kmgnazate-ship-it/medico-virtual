import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Colores, Espacio } from '@/module/compartido/estilos/tema';

interface Props extends TextInputProps {
  etiqueta: string;
  error?: string;
  /** true = campo de contraseña con botón para mostrarla u ocultarla. */
  secreto?: boolean;
}

/** Casilla con etiqueta y mensaje de error debajo (validación por campo). */
export function CampoTexto({ etiqueta, error, secreto, style, ...resto }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={estilos.contenedor}>
      <Text style={estilos.etiqueta}>{etiqueta}</Text>
      <View style={[estilos.caja, error ? estilos.cajaError : null]}>
        <TextInput
          style={[estilos.input, style]}
          placeholderTextColor={Colores.textoTenue}
          secureTextEntry={secreto && !visible}
          autoCapitalize="none"
          autoCorrect={false}
          {...resto}
        />
        {secreto ? (
          <Pressable
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setVisible((v) => !v)}
            style={estilos.ojo}
          >
            <Text style={estilos.ojoTexto}>{visible ? '🙈' : '👁'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={estilos.error}>{error}</Text> : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: { width: '100%', marginBottom: Espacio.tres },
  etiqueta: { fontSize: 14, fontWeight: '600', color: Colores.texto, marginBottom: Espacio.uno },
  caja: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colores.borde,
    borderRadius: 10,
  },
  cajaError: { borderColor: Colores.peligro },
  input: { flex: 1, padding: Espacio.tres, fontSize: 15, color: Colores.texto },
  ojo: { paddingHorizontal: Espacio.tres, paddingVertical: Espacio.dos },
  ojoTexto: { fontSize: 18 },
  error: { color: Colores.peligro, fontSize: 13, marginTop: Espacio.uno },
});
