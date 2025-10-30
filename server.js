// require('dotenv').config();
// const express = require('express');
// const http = require('http');
// const { Server } = require('socket.io');
// const cors = require('cors');
// const castController = require('./services/castController');

// const app = express();
// const server = http.createServer(app);

// // Configuración de CORS
// app.use(cors());
// app.use(express.json());

// // Configuración de Socket.io con CORS
// const io = new Server(server, {
//   cors: {
//      origin: [
//       "http://localhost:4200",
//       "http://192.168.1.9:4200"  // Agrega tu IP
//     ],
      
//     methods: ["GET", "POST"],
//     credentials: true
//   }
// });

// // Estado del juego
// let gameState = {
//   winner: null,
//   isLocked: false,
//   players: [],
//   history: []
// };

// // Endpoint de salud
// app.get('/health', (req, res) => {
//   res.json({ status: 'ok', players: gameState.players.length });
// });

// // Endpoint para obtener el estado actual
// app.get('/api/game-state', (req, res) => {
//   res.json(gameState);
// });

// // Manejador de conexiones Socket.io
// io.on('connection', (socket) => {
//   console.log('🔌 Usuario conectado:', socket.id);

//   // Enviar estado actual al nuevo cliente
//   socket.emit('game-state', gameState);

//   // Registrar jugador
//   socket.on('register-player', (playerData) => {
//     const player = {
//       id: socket.id,
//       name: playerData.name,
//       color: playerData.color || getRandomColor(),
//       connectedAt: new Date()
//     };

//     gameState.players.push(player);
//     console.log(`✅ Jugador registrado: ${player.name}`);
    
//     // Notificar a todos sobre el nuevo jugador
//     io.emit('player-joined', player);
//     io.emit('players-update', gameState.players);
//   });

//   // Manejar presión de botón
//   socket.on('button-press', (playerData) => {
//     // Solo procesar si el juego no está bloqueado
//     if (!gameState.isLocked) {
//       gameState.isLocked = true;
//       gameState.winner = {
//         id: socket.id,
//         name: playerData.name,
//         color: playerData.color,
//         timestamp: new Date()
//       };

//       console.log(`🏆 GANADOR: ${playerData.name}`);

//       // Agregar al historial
//       gameState.history.unshift({
//         winner: gameState.winner,
//         round: gameState.history.length + 1
//       });

//       // Mantener solo últimos 10 rounds
//       if (gameState.history.length > 10) {
//         gameState.history = gameState.history.slice(0, 10);
//       }

//       // Notificar a todos
//       io.emit('winner-announced', gameState.winner);

//       // Intentar pausar el video si está en modo local
//       if (process.env.MODE === 'local' && process.env.CHROMECAST_IP) {
//         castController.pauseVideo()
//           .then(() => console.log('⏸️ Video pausado'))
//           .catch(err => console.log('⚠️ No se pudo pausar el video:', err.message));
//       }

//       // Desbloquear después de 3 segundos
//       setTimeout(() => {
//         gameState.isLocked = false;
//         io.emit('game-unlocked');
//         console.log('🔓 Juego desbloqueado');
//       }, 3000);
//     }
//   });

//   // Resetear el juego (solo admin)
//   socket.on('reset-game', () => {
//     gameState.winner = null;
//     gameState.isLocked = false;
//     console.log('🔄 Juego reseteado');
//     io.emit('game-reset');
//   });

//   // Limpiar historial (solo admin)
//   socket.on('clear-history', () => {
//     gameState.history = [];
//     console.log('🗑️ Historial limpiado');
//     io.emit('history-cleared');
//   });

//   // Desconexión
//   socket.on('disconnect', () => {
//     const player = gameState.players.find(p => p.id === socket.id);
//     if (player) {
//       console.log(`👋 Jugador desconectado: ${player.name}`);
//       gameState.players = gameState.players.filter(p => p.id !== socket.id);
//       io.emit('player-left', player);
//       io.emit('players-update', gameState.players);
//     }
//   });
// });

// // Función auxiliar para generar colores aleatorios
// function getRandomColor() {
//   const colors = [
//     '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', 
//     '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2'
//   ];
//   return colors[Math.floor(Math.random() * colors.length)];
// }

// // Agregar al final del archivo, antes de server.listen
// io.on('connection', (socket) => {
//   socket.on('debug-chromecast', async () => {
//     try {
//       const Client = require('castv2-client').Client;
//       const client = new Client();
      
//       client.connect(process.env.CHROMECAST_IP, () => {
//         client.getSessions((err, sessions) => {
//           if (err) {
//             socket.emit('debug-result', { error: err.message });
//             return;
//           }
          
//           socket.emit('debug-result', { 
//             sessions: sessions.map(s => ({
//               appId: s.appId,
//               displayName: s.displayName,
//               statusText: s.statusText,
//               transportId: s.transportId
//             }))
//           });
          
//           client.close();
//         });
//       });
//     } catch (error) {
//       socket.emit('debug-result', { error: error.message });
//     }
//   });
// });

// const PORT = process.env.PORT || 3000;
// server.listen(PORT, () => {
//   console.log(`
//   🎮 ================================
//   🚀 Servidor iniciado en puerto ${PORT}
//   🌍 Modo: ${process.env.MODE || 'remoto'}
//   🎯 Frontend: ${process.env.FRONTEND_URL || 'http://localhost:4200'}
//   🎮 ================================
//   `);
// });

const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: [
     "http://localhost:4200",
     "http://192.168.1.9:4200"  // Agrega tu IP
    ],
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// Estado del juego
const gameState = {
  players: new Map(),
  isLocked: false,
  winner: null,
  history: []
};

// Eventos de Socket.io
io.on('connection', (socket) => {
  console.log('🔌 Usuario conectado:', socket.id);

  // Registrar jugador
  socket.on('register-player', (playerData) => {
    gameState.players.set(socket.id, {
      id: socket.id,
      name: playerData.name,
      color: playerData.color,
      connectedAt: new Date()
    });
    
    console.log('✅ Jugador registrado:', playerData.name);
    
    // Enviar lista actualizada de jugadores al admin
    io.emit('players-updated', Array.from(gameState.players.values()));
  });

  // Presión del botón
  socket.on('button-press', (playerData) => {
    if (!gameState.isLocked) {
      gameState.isLocked = true;
      gameState.winner = {
        id: socket.id,
        name: playerData.name,
        color: playerData.color,
        timestamp: new Date()
      };

      console.log('🏆 GANADOR:', playerData.name);
      console.log('⏸️ PAUSA EL VIDEO MANUALMENTE CON EL CONTROL');
      
      // Agregar a historial
      gameState.history.unshift({
        winner: gameState.winner,
        round: gameState.history.length + 1,
        timestamp: new Date()
      });

      // Mantener solo últimas 10 rondas
      if (gameState.history.length > 10) {
        gameState.history = gameState.history.slice(0, 10);
      }

      // Notificar a todos los clientes
      io.emit('winner-announced', {
        winner: gameState.winner,
        totalPlayers: gameState.players.size
      });

      // Desbloquear después de 3 segundos
      setTimeout(() => {
        gameState.isLocked = false;
        gameState.winner = null;
        io.emit('game-unlocked');
        console.log('🔓 Juego desbloqueado - Listo para siguiente ronda');
      }, 3000);
    } else {
      console.log(`⏸️ ${playerData.name} presionó tarde (botón bloqueado)`);
    }
  });

  // Resetear juego desde admin
  socket.on('reset-game', () => {
    gameState.isLocked = false;
    gameState.winner = null;
    io.emit('game-unlocked');
    console.log('🔄 Juego reseteado manualmente por admin');
  });

  // Limpiar historial
  socket.on('clear-history', () => {
    gameState.history = [];
    io.emit('history-updated', []);
    console.log('🗑️ Historial limpiado');
  });

  // Obtener estado actual
  socket.on('get-game-state', () => {
    socket.emit('game-state', {
      players: Array.from(gameState.players.values()),
      isLocked: gameState.isLocked,
      winner: gameState.winner,
      history: gameState.history
    });
  });

  // Desconexión
  socket.on('disconnect', () => {
    const player = gameState.players.get(socket.id);
    if (player) {
      console.log('👋 Jugador desconectado:', player.name);
      gameState.players.delete(socket.id);
      io.emit('players-updated', Array.from(gameState.players.values()));
    }
  });
});

// Rutas básicas
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok',
    players: gameState.players.size,
    isLocked: gameState.isLocked
  });
});

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => {
  console.log('🎮 Servidor corriendo en puerto', PORT);
  console.log('🎯 Modo: PAUSA MANUAL (control remoto)');
  console.log('📱 Frontend:', process.env.FRONTEND_URL || 'http://localhost:4200');
});
