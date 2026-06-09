# Decentralized Lottery Frontend

Front-end sencillo para el contrato `DecentralizedLottery` hecho en Solidity.

## Stack
- React
- Vite
- TypeScript
- ethers.js

## Configuración
1. Copia `.env.example` a `.env.local`.
2. Reemplaza `VITE_LOTTERY_ADDRESS` con la dirección desplegada de `DecentralizedLottery`.
3. Ajusta `VITE_CHAIN_ID` si estás en otra red.
4. Instala dependencias y ejecuta el proyecto.

## Scripts
- `npm run dev`
- `npm run build`
- `npm run preview`

## Funcionalidad
- Conectar MetaMask.
- Ver datos básicos del contrato.
- Comprar tokens.
- Devolver tokens.
- Comprar tickets.
- Consultar tickets del usuario.
- Generar ganador si la cuenta conectada es el owner.

## Nota
El front asume que el contrato `DecentralizedLottery` ya está desplegado. Si quieres, puedes pegar también la dirección del contrato NFT o ampliar la UI para mostrarlo, pero no es necesario para operar la lotería principal.
