const Client = require('castv2-client').Client;
const DefaultMediaReceiver = require('castv2-client').DefaultMediaReceiver;

class CastController {
  constructor() {
    this.client = null;
    this.player = null;
    this.chromecastIp = process.env.CHROMECAST_IP;
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.client = new Client();
      
      this.client.connect(this.chromecastIp, () => {
        console.log('✅ Conectado a Chromecast');
        
        this.client.getSessions((err, sessions) => {
          if (err) {
            console.error('Error al obtener sesiones:', err);
            return reject(err);
          }

          const activeSession = sessions.find(s => 
            s.appId && s.statusText && s.statusText !== ''
          );

          if (!activeSession) {
            console.log('⚠️ No hay sesiones activas con contenido');
            return reject(new Error('No hay contenido reproduciéndose'));
          }

          console.log('📺 Sesión activa encontrada:', activeSession.displayName);
          console.log('🎬 App ID:', activeSession.appId);
          
          this.client.join(activeSession, DefaultMediaReceiver, (err, player) => {
            if (err) {
              console.error('Error al unirse a la sesión:', err);
              return reject(err);
            }
            
            this.player = player;
            console.log('✅ Conectado a la sesión de medios');
            
            // ⏱️ ESPERAR A QUE EL PLAYER ESTÉ LISTO
            setTimeout(() => {
              resolve(player);
            }, 500);
          });
        });
      });

      this.client.on('error', (err) => {
        console.error('Error en el cliente:', err);
        reject(err);
      });
    });
  }

  async pauseVideo() {
    try {
      if (this.client) {
        this.client.close();
      }
      
      await this.connect();

      return new Promise((resolve, reject) => {
        // 🔄 INTENTAR PAUSAR DIRECTAMENTE SIN VERIFICAR ESTADO
        console.log('⏸️ Intentando pausar...');
        
        this.player.pause((err) => {
          if (err) {
            console.error('❌ Error al pausar:', err.message);
            
            // Si falla, intentar con stop
            console.log('🔄 Intentando detener en su lugar...');
            this.player.stop((err2) => {
              if (err2) {
                console.error('❌ También falló stop:', err2.message);
                return reject(err);
              }
              console.log('⏹️ Contenido detenido');
              resolve();
            });
          } else {
            console.log('✅ Video pausado exitosamente');
            resolve();
          }
        });
      });
    } catch (error) {
      console.error('Error en pauseVideo:', error.message);
      throw error;
    }
  }

  disconnect() {
    if (this.client) {
      this.client.close();
      console.log('🔌 Desconectado del Chromecast');
    }
  }
}

module.exports = new CastController();