/**
 * FOGATA DE HESTIA (animada, sin imágenes): el fuego sagrado del hogar.
 *  - encendida: llama alta y brillante  -> estás bien.
 *  - media:     llama pequeña y tenue   -> estable, pero ve al médico.
 *  - apagada:   solo humo               -> estado grave.
 */
import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import type { EstadoFogata } from '@/module/consultas/logica/triaje';

interface Props {
  estado: EstadoFogata;
  tamano?: number;
}

/** Bucle de "parpadeo" del fuego. */
function useParpadeo(duracion: number) {
  const valor = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const bucle = Animated.loop(
      Animated.sequence([
        Animated.timing(valor, { toValue: 1, duration: duracion, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(valor, { toValue: 0, duration: duracion, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    bucle.start();
    return () => bucle.stop();
  }, [valor, duracion]);
  return valor;
}

/** Gota de fuego: cuadrado redondeado con una esquina en punta, girado para que apunte arriba. */
function Llama({ ancho, color, valor, desfase }: { ancho: number; color: string; valor: Animated.Value; desfase: number }) {
  const escalaY = valor.interpolate({ inputRange: [0, 1], outputRange: [1 - desfase, 1.1 + desfase] });
  const escalaX = valor.interpolate({ inputRange: [0, 1], outputRange: [1 + desfase / 2, 0.94] });
  return (
    <Animated.View style={{ position: 'absolute', bottom: 0, transform: [{ scaleY: escalaY }, { scaleX: escalaX }] }}>
      <View
        style={{
          width: ancho,
          height: ancho,
          backgroundColor: color,
          borderRadius: ancho / 2,
          borderTopRightRadius: 0,
          transform: [{ rotate: '-45deg' }],
        }}
      />
    </Animated.View>
  );
}

function Humo({ tamano, retraso }: { tamano: number; retraso: number }) {
  const valor = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const bucle = Animated.loop(
      Animated.sequence([
        Animated.delay(retraso),
        Animated.timing(valor, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(valor, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    bucle.start();
    return () => bucle.stop();
  }, [valor, retraso]);
  return (
    <Animated.View
      style={{
        position: 'absolute',
        bottom: tamano * 0.3,
        width: tamano * 0.16,
        height: tamano * 0.16,
        borderRadius: tamano,
        backgroundColor: '#9C9188',
        opacity: valor.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.55, 0] }),
        transform: [
          { translateY: valor.interpolate({ inputRange: [0, 1], outputRange: [0, -tamano * 0.6] }) },
          { translateX: valor.interpolate({ inputRange: [0, 1], outputRange: [0, (retraso % 2 ? 1 : -1) * tamano * 0.12] }) },
          { scale: valor.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.8] }) },
        ],
      }}
    />
  );
}

export function Fogata({ estado, tamano = 150 }: Props) {
  const parpadeo = useParpadeo(estado === 'media' ? 700 : 420);
  const fuerza = estado === 'encendida' ? 1 : 0.55;
  const brillo = parpadeo.interpolate({ inputRange: [0, 1], outputRange: [0.35 * fuerza, 0.6 * fuerza] });
  const tronco = estado === 'apagada' ? '#4A3F37' : '#6B3F1F';

  return (
    <View style={[estilos.caja, { width: tamano, height: tamano }]} accessibilityRole="image" accessibilityLabel={`Fogata ${estado}`}>
      {estado !== 'apagada' ? (
        <Animated.View
          style={{
            position: 'absolute',
            bottom: tamano * 0.08,
            width: tamano * 0.9 * fuerza + tamano * 0.1,
            height: tamano * 0.9 * fuerza + tamano * 0.1,
            borderRadius: tamano,
            backgroundColor: '#F4A23A',
            opacity: brillo,
          }}
        />
      ) : null}

      {/* Llamas */}
      {estado !== 'apagada' ? (
        <View style={[estilos.llamas, { bottom: tamano * 0.2, height: tamano * 0.7 }]}>
          <Llama ancho={tamano * 0.42 * fuerza} color="#C2361B" valor={parpadeo} desfase={0.06} />
          <Llama ancho={tamano * 0.3 * fuerza} color="#F07A1A" valor={parpadeo} desfase={0.1} />
          <Llama ancho={tamano * 0.17 * fuerza} color="#FFD34D" valor={parpadeo} desfase={0.14} />
        </View>
      ) : (
        <View style={[estilos.llamas, { bottom: tamano * 0.2, height: tamano * 0.8 }]}>
          <Humo tamano={tamano} retraso={0} />
          <Humo tamano={tamano} retraso={700} />
          <Humo tamano={tamano} retraso={1400} />
          <View style={[estilos.brasa, { width: tamano * 0.3, height: tamano * 0.06, borderRadius: tamano }]} />
        </View>
      )}

      {/* Troncos cruzados */}
      <View style={[estilos.tronco, { width: tamano * 0.7, height: tamano * 0.11, bottom: tamano * 0.1, backgroundColor: tronco, transform: [{ rotate: '14deg' }] }]} />
      <View style={[estilos.tronco, { width: tamano * 0.7, height: tamano * 0.11, bottom: tamano * 0.1, backgroundColor: tronco, transform: [{ rotate: '-14deg' }] }]} />
      {/* Piedras del hogar */}
      <View style={[estilos.piedras, { width: tamano * 0.9, height: tamano * 0.07, bottom: tamano * 0.03 }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  caja: { alignItems: 'center', justifyContent: 'flex-end', alignSelf: 'center' },
  llamas: { position: 'absolute', width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  brasa: { position: 'absolute', bottom: 0, backgroundColor: '#7A2E12', opacity: 0.7 },
  tronco: { position: 'absolute', borderRadius: 8 },
  piedras: { position: 'absolute', borderRadius: 20, backgroundColor: '#B9AE9C' },
});
