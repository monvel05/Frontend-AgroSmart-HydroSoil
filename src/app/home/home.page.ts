import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { AgroSmartService } from '../services/agrosmart.service';
import { HelpTopic, UiPreferencesService } from '../services/ui-preferences.service';
import type {
  BitacoraSensor,
  DashboardData,
  DispositivoSeguridad,
  HoneypotEvento,
  HoneypotResumenResponse,
  LecturaSensor,
  ProcesamientoIA,
  RutinaRiego,
  UsuarioAgroSmart,
} from '../models/agrosmart.models';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
})
export class HomePage implements OnInit, OnDestroy {
  public readonly agroService = inject(AgroSmartService);
  public readonly ui = inject(UiPreferencesService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  ayudaActiva: HelpTopic | null = null;

  usuario!: UsuarioAgroSmart;
  vistaActiva: 'dashboard' | 'riegos' | 'bitacoras' | 'circuitos' = 'dashboard';

  // Filtros globales
  filtroDispositivo = 'todos';
  filtroCultivo = 'todos';

  // Estado general cargado del backend
  dashboardData: DashboardData | null = null;
  circuitos: DispositivoSeguridad[] = [];
  lecturas: LecturaSensor[] = [];
  rutinas: RutinaRiego[] = [];
  bitacoras: BitacoraSensor[] = [];
  honeypotData: HoneypotResumenResponse | null = null;
  honeypotEventos: HoneypotEvento[] = [];
  editandoHoneypot = false;
  honeypotForm = {
    nombre_nodo: 'agrosmart_honeypot (Conpot ICS/SCADA)',
    vm_ip: '192.168.120.52',
    dozzle_port: 8080,
    technodrome_port: 8800,
  };

  mensajeToast = '';
  cargandoDatos = false;
  procesandoAccion = false;

  // 1. Simulador de telemetría rápida (Dashboard)
  simDispositivoId = 'ESP32-CIRCUITO-01';
  simHumedad = 38.5;
  simPh = 6.3;
  simEc = 1.75;

  // 2. Formulario de Configuración de Riego Manual
  manualDispositivoId = 'ESP32-CIRCUITO-01';
  manualDuracionMin = 25;
  manualVolumenLitros = 280;
  manualNutrienteA = 40;
  manualNutrienteB = 25;
  manualEjecutarAhora = true;
  manualFechaProgramada = '2026-11-09T19:00:00';

  // 3. Optimización de Riego con IA (Modelo 2)
  iaDispositivoId = 'ESP32-CIRCUITO-01';
  iaHumedad = 36.0;
  iaPh = 6.4;
  iaEc = 1.8;
  ultimaEvaporacionPredicha: number | null = null;

  // 4. Bitácoras y Detección de Plagas (Modelo 1 - Minería de Texto)
  bitacoraDispositivoId = 'ESP32-CIRCUITO-02';
  bitacoraTextoRaw = '';
  previsualizacionIA: ProcesamientoIA | null = null;

  // 5. Gestión Multi-Circuito ESP32 + Código .ino
  editandoCircuitoId: string | null = null;
  readonly catalogoSensores = [
    { id: 'humedad_suelo', labelEs: 'Humedad Suelo', labelEn: 'Soil Moisture', pin: 'GPIO 34' },
    { id: 'ph', labelEs: 'Sensor pH', labelEn: 'pH Sensor', pin: 'GPIO 35' },
    { id: 'ec', labelEs: 'Electroconductividad (EC)', labelEn: 'EC Sensor', pin: 'GPIO 32' },
    { id: 'dht11', labelEs: 'Temp. y Humedad (DHT11)', labelEn: 'Temp/Hum (DHT11)', pin: 'GPIO 4' },
    { id: 'lluvia', labelEs: 'Sensor de Lluvia', labelEn: 'Rain Sensor', pin: 'GPIO 33' },
    { id: 'flujo', labelEs: 'Sensor de Caudal/Flujo', labelEn: 'Flow Sensor', pin: 'GPIO 27' },
    { id: 'valvula', labelEs: 'Electroválvula / Bomba', labelEn: 'Solenoid Valve', pin: 'GPIO 26' },
  ];

  nuevoCircuito = {
    dispositivo_id: 'ESP32-CIRCUITO-04',
    nombre_circuito: 'Circuito 4 — Pimiento Morrón (Invernadero C)',
    sector_id: 'Invernadero Hidropónico C1',
    tipo_cultivo: 'hidroponico',
    ip_asignada: '192.168.1.104',
    tipo: 'ESP32 + Sensores pH/EC/Humedad + Electroválvula Solenoide',
    area_cobertura_m2: 300,
    sensores: ['humedad_suelo', 'ph', 'ec', 'valvula'] as string[],
  };

  codigoInoSeleccionado: {
    dispositivo_id: string;
    nombre_archivo: string;
    codigo_ino: string;
  } | null = null;

  private pollingTimer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.inicializarSesion();
  }

  ionViewWillEnter(): void {
    this.inicializarSesion();
  }

  ionViewWillLeave(): void {
    this.detenerAutoRefresco();
  }

  ngOnDestroy(): void {
    this.detenerAutoRefresco();
  }

  private iniciarAutoRefresco(): void {
    this.detenerAutoRefresco();
    this.pollingTimer = setInterval(() => {
      if (!this.cargandoDatos) {
        this.cargarDatos(true);
      }
    }, 8000);
  }

  private detenerAutoRefresco(): void {
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
      this.pollingTimer = null;
    }
  }

  private inicializarSesion(): void {
    this.usuario = this.agroService.getUsuarioActual();
    this.vistaActiva = 'dashboard';
    this.filtroDispositivo = 'todos';
    this.filtroCultivo = 'todos';
    this.codigoInoSeleccionado = null;
    this.previsualizacionIA = null;
    this.ultimaEvaporacionPredicha = null;
    this.nuevoCircuito.dispositivo_id = `ESP32-${this.usuario.agricultor_id}-01`;
    this.cargarDatos();
    this.iniciarAutoRefresco();
  }

  cambiarVista(vista: 'dashboard' | 'riegos' | 'bitacoras' | 'circuitos'): void {
    this.vistaActiva = vista;
    this.cdr.detectChanges();
  }

  abrirAyuda(topic: HelpTopic): void {
    this.ayudaActiva = topic;
    this.cdr.detectChanges();
  }

  cerrarAyuda(): void {
    this.ayudaActiva = null;
    this.cdr.detectChanges();
  }

  toggleTheme(): void {
    this.ui.toggleTheme();
    this.cdr.detectChanges();
  }

  toggleLang(): void {
    this.ui.toggleLang();
    this.cdr.detectChanges();
  }

  cargarDatos(silencioso = false, notificarEstado = false): void {
    if (!silencioso) {
      this.cargandoDatos = true;
      this.cdr.detectChanges();
    }
    this.agroService.getDashboard(this.filtroDispositivo, this.filtroCultivo).subscribe({
      next: (data) => {
        this.cargandoDatos = false;
        this.dashboardData = data;
        this.circuitos = data.circuitos;
        this.lecturas = data.lecturas_recientes;
        this.rutinas = data.rutinas_recientes;
        this.bitacoras = data.bitacoras_recientes;
        if (data.honeypot) {
          this.honeypotData = data.honeypot;
          this.honeypotEventos = data.honeypot.eventos;
          if (data.honeypot.configurado && data.honeypot.vm_ip) {
            this.honeypotForm.vm_ip = data.honeypot.vm_ip;
            this.honeypotForm.nombre_nodo = data.honeypot.nodo || this.honeypotForm.nombre_nodo;
          }
        }

        const ids = new Set(this.circuitos.map((c) => c.dispositivo_id));
        const fallbackId = this.circuitos[0]?.dispositivo_id || '';
        if (!ids.has(this.simDispositivoId)) this.simDispositivoId = fallbackId;
        if (!ids.has(this.manualDispositivoId)) this.manualDispositivoId = fallbackId;
        if (!ids.has(this.iaDispositivoId)) this.iaDispositivoId = fallbackId;
        if (!ids.has(this.bitacoraDispositivoId)) this.bitacoraDispositivoId = fallbackId;

        if (notificarEstado) {
          const enLinea = this.circuitos.filter((c) => this.esp32EnLinea(c));
          if (enLinea.length > 0) {
            const lista = enLinea.map((c) => c.dispositivo_id).join(', ');
            this.mostrarNotificacion(
              this.ui.lang === 'en'
                ? `ESP32 online: ${lista}`
                : `ESP32 conectado en línea: ${lista}`
            );
          } else {
            this.mostrarNotificacion(
              this.ui.lang === 'en'
                ? 'No ESP32 heartbeat received in the last 35 seconds.'
                : 'Sin señal del ESP32 en los últimos 35 segundos (desconectado).'
            );
          }
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.cargandoDatos = false;
        if (err?.status === 401) {
          this.cerrarSesion();
          return;
        }
        if (!silencioso) {
          this.mostrarNotificacion('No se pudo cargar el dashboard. Verifica que FastAPI esté encendido.');
        }
        this.cdr.detectChanges();
      },
    });
  }

  refrescarEstadoEsp32(): void {
    this.cargarDatos(false, true);
  }

  formatearUltimoContacto(iso?: string): string {
    if (!iso) {
      return this.ui.lang === 'en' ? 'Never' : 'Nunca';
    }
    return iso.replace('T', ' ');
  }

  esp32EnLinea(circuito?: DispositivoSeguridad): boolean {
    if (!circuito?.ultimo_heartbeat_iot) return false;
    const t = Date.parse(circuito.ultimo_heartbeat_iot);
    return !Number.isNaN(t) && Date.now() - t < 35 * 1000;
  }

  get tieneEsp32EnLinea(): boolean {
    return this.circuitos.some((c) => this.esp32EnLinea(c));
  }

  get esUsuarioDemo(): boolean {
    const email = (this.usuario?.email || '').toLowerCase();
    return email === 'admin@agrosmart.mx' || email === 'campo@agrosmart.mx';
  }

  mostrarNotificacion(texto: string): void {
    this.mensajeToast = texto;
    this.cdr.detectChanges();
    setTimeout(() => {
      if (this.mensajeToast === texto) {
        this.mensajeToast = '';
        this.cdr.detectChanges();
      }
    }, 4000);
  }

  obtenerCircuitoPorId(dispositivoId: string): DispositivoSeguridad | undefined {
    return this.circuitos.find((c) => c.dispositivo_id === dispositivoId);
  }

  // ==========================================================================
  // ACCIONES DASHBOARD Y TELEMETRÍA
  // ==========================================================================
  registrarLecturaSimulada(): void {
    const c = this.obtenerCircuitoPorId(this.simDispositivoId) || this.circuitos[0];
    if (!c) {
      this.mostrarNotificacion('Primero registra un circuito ESP32 en la pestaña Seguridad.');
      return;
    }
    this.procesandoAccion = true;
    this.agroService
      .simularLectura({
        dispositivo_id: c.dispositivo_id,
        sector_id: c.sector_id || 'Sector Norte - Parcela A1',
        tipo_cultivo: c.tipo_cultivo || 'rodado',
        humedad_suelo: Number(this.simHumedad),
        ph: Number(this.simPh),
        electroconductividad: Number(this.simEc),
      })
      .subscribe({
        next: (lec) => {
          this.procesandoAccion = false;
          this.mostrarNotificacion(
            `Lectura registrada en ${lec.dispositivo_id}. Evaporación IA: ${lec.lecturas.evaporacion_predicha} mm/día`,
          );
          this.cargarDatos();
        },
        error: (err) => {
          this.procesandoAccion = false;
          this.mostrarNotificacion(err?.error?.detail || 'Error al registrar lectura.');
        },
      });
  }

  restaurarDatosPrueba(): void {
    this.procesandoAccion = true;
    this.agroService.restaurarSeed().subscribe({
      next: (res) => {
        this.procesandoAccion = false;
        this.mostrarNotificacion(res.mensaje);
        this.cargarDatos();
      },
      error: (err) => {
        this.procesandoAccion = false;
        this.mostrarNotificacion(err?.error?.detail || 'Error al restaurar datos.');
      },
    });
  }

  // ==========================================================================
  // ACCIONES RIEGOS MANUALES Y OPTIMIZACIÓN IA
  // ==========================================================================
  guardarRiegoManual(): void {
    const c = this.obtenerCircuitoPorId(this.manualDispositivoId) || this.circuitos[0];
    if (!c) {
      this.mostrarNotificacion('Primero registra un circuito ESP32 en la pestaña Seguridad.');
      return;
    }
    this.procesandoAccion = true;
    this.agroService
      .crearRiegoManual({
        dispositivo_id: c.dispositivo_id,
        sector_id: c.sector_id || 'Sector Norte - Parcela A1',
        tipo_cultivo: c.tipo_cultivo || 'rodado',
        duracion_minutos: Number(this.manualDuracionMin),
        volumen_agua_litros: Number(this.manualVolumenLitros),
        nutriente_a: Number(this.manualNutrienteA),
        nutriente_b: Number(this.manualNutrienteB),
        ejecutar_ahora: this.manualEjecutarAhora,
        fecha_programada: this.manualFechaProgramada,
      })
      .subscribe({
        next: (rutina) => {
          this.procesandoAccion = false;
          this.mostrarNotificacion(
            this.manualEjecutarAhora
              ? `Riego manual iniciado en ${rutina.dispositivo_id} (${rutina.parametros_optimizados.duracion_minutos} min).`
              : `Riego manual programado para ${rutina.sector_id}.`,
          );
          this.cargarDatos();
        },
        error: (err) => {
          this.procesandoAccion = false;
          this.mostrarNotificacion(err?.error?.detail || 'Error al guardar rutina manual.');
        },
      });
  }

  ejecutarOptimizacionIA(): void {
    const c = this.obtenerCircuitoPorId(this.iaDispositivoId) || this.circuitos[0];
    if (!c) {
      this.mostrarNotificacion('Primero registra un circuito ESP32 en la pestaña Seguridad.');
      return;
    }
    this.procesandoAccion = true;
    this.agroService
      .optimizarRiegoConIA({
        dispositivo_id: c.dispositivo_id,
        sector_id: c.sector_id || 'Sector Norte - Parcela A1',
        tipo_cultivo: c.tipo_cultivo || 'rodado',
        humedad_suelo: Number(this.iaHumedad),
        ph: Number(this.iaPh),
        electroconductividad: Number(this.iaEc),
      })
      .subscribe({
        next: (res) => {
          this.procesandoAccion = false;
          this.ultimaEvaporacionPredicha = res.evaporacion_predicha;
          this.mostrarNotificacion(
            `IA generó rutina óptima (${res.rutina.parametros_optimizados.duracion_minutos} min / ${res.rutina.parametros_optimizados.volumen_agua_litros} L) para ${res.rutina.sector_id}.`,
          );
          this.cargarDatos();
        },
        error: (err) => {
          this.procesandoAccion = false;
          this.mostrarNotificacion(err?.error?.detail || 'Error al optimizar con IA.');
        },
      });
  }

  actualizarEstadoRutina(rutina: RutinaRiego, nuevoEstado: string): void {
    this.procesandoAccion = true;
    this.agroService.cambiarEstadoRutina(rutina._id, nuevoEstado).subscribe({
      next: () => {
        this.procesandoAccion = false;
        this.mostrarNotificacion(`Rutina actualizada a estado: ${nuevoEstado}`);
        this.cargarDatos();
      },
      error: (err) => {
        this.procesandoAccion = false;
        this.mostrarNotificacion(err?.error?.detail || 'Error al actualizar estado.');
      },
    });
  }

  eliminarRutina(rutina: RutinaRiego): void {
    this.agroService.eliminarRutina(rutina._id).subscribe({
      next: () => {
        this.mostrarNotificacion(`Rutina de ${rutina.sector_id} eliminada.`);
        this.cargarDatos();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al eliminar rutina.'),
    });
  }

  // ==========================================================================
  // ACCIONES BITÁCORAS Y DETECCIÓN DE PLAGAS (MINERÍA DE TEXTO)
  // ==========================================================================
  cargarEjemploBitacora(tipo: 'mosca' | 'arana' | 'sano'): void {
    if (tipo === 'mosca') {
      this.bitacoraTextoRaw =
        'Se detectan colonias de mosca blanca en el envés de las hojas de jitomate con presencia de melaza y amarillamiento foliar.';
    } else if (tipo === 'arana') {
      this.bitacoraTextoRaw =
        'Alerta urgente: presencia de araña roja y finas telarañas en los brotes jóvenes por baja humedad ambiental.';
    } else {
      this.bitacoraTextoRaw =
        'Inspección matutina sin anomalías. Cultivo con vigor saludable, hojas limpias y humedad uniforme en el sustrato.';
    }
    this.analizarBitacoraEnVivo();
  }

  analizarBitacoraEnVivo(): void {
    if (!this.bitacoraTextoRaw.trim()) return;
    this.agroService.previsualizarAnalisisPlaga(this.bitacoraTextoRaw).subscribe({
      next: (res) => {
        this.previsualizacionIA = res;
        this.cdr.detectChanges();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al analizar bitácora.'),
    });
  }

  guardarBitacoraConIA(): void {
    if (!this.bitacoraTextoRaw.trim()) {
      this.mostrarNotificacion('Escribe una observación de campo para analizar con IA.');
      return;
    }
    const c = this.obtenerCircuitoPorId(this.bitacoraDispositivoId) || this.circuitos[0];
    this.agroService
      .crearBitacora({
        agricultor_id: this.usuario.agricultor_id,
        dispositivo_id: this.bitacoraDispositivoId,
        sector_id: c?.sector_id || 'Sector Norte - Parcela A1',
        texto_raw: this.bitacoraTextoRaw,
      })
      .subscribe({
        next: (nueva) => {
          this.previsualizacionIA = nueva.procesamiento_ia;
          this.bitacoraTextoRaw = '';
          this.mostrarNotificacion(
            `Bitácora clasificada por IA: ${nueva.procesamiento_ia.plaga_detectada} (Urgencia ${nueva.procesamiento_ia.nivel_urgencia}).`,
          );
          this.cargarDatos();
        },
        error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al guardar bitácora.'),
      });
  }

  eliminarBitacora(bitacora: BitacoraSensor): void {
    this.agroService.eliminarBitacora(bitacora._id).subscribe({
      next: () => {
        this.mostrarNotificacion('Bitácora eliminada correctamente.');
        this.cargarDatos();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al eliminar bitácora.'),
    });
  }

  // ==========================================================================
  // ACCIONES CIRCUITOS ESP32 Y SEGURIDAD INFORMÁTICA
  // ==========================================================================
  toggleValvulaCircuito(circuito: DispositivoSeguridad): void {
    if (!this.esp32EnLinea(circuito)) {
      this.mostrarNotificacion(
        `ESP32 ${circuito.dispositivo_id} desconectado: conecta el circuito físico para abrir o cerrar la válvula.`,
      );
      return;
    }
    const nuevoEstado = !circuito.valvula_abierta;
    this.agroService.controlarValvula(circuito.dispositivo_id, nuevoEstado).subscribe({
      next: () => {
        this.mostrarNotificacion(
          `Electroválvula de ${circuito.dispositivo_id} ${nuevoEstado ? 'ABIERTA (Regando)' : 'CERRADA'}.`,
        );
        this.cargarDatos();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al controlar electroválvula.'),
    });
  }

  tieneSensorCircuito(sensorId: string): boolean {
    return this.nuevoCircuito.sensores.includes(sensorId);
  }

  toggleSensorCircuito(sensorId: string): void {
    const idx = this.nuevoCircuito.sensores.indexOf(sensorId);
    if (idx >= 0) {
      if (this.nuevoCircuito.sensores.length > 1) {
        this.nuevoCircuito.sensores.splice(idx, 1);
      } else {
        this.mostrarNotificacion('Selecciona al menos 1 componente para el ESP32.');
      }
    } else {
      this.nuevoCircuito.sensores.push(sensorId);
    }
    this.cdr.detectChanges();
  }

  cargarEdicionCircuito(circuito: DispositivoSeguridad): void {
    this.editandoCircuitoId = circuito.dispositivo_id;
    this.nuevoCircuito = {
      dispositivo_id: circuito.dispositivo_id,
      nombre_circuito: circuito.nombre_circuito || circuito.sector_id || '',
      sector_id: circuito.sector_id || '',
      tipo_cultivo: circuito.tipo_cultivo || 'rodado',
      ip_asignada: circuito.seguridad?.ip_asignada || '192.168.1.104',
      tipo: circuito.tipo,
      area_cobertura_m2: circuito.area_cobertura_m2 || 250,
      sensores: [...(circuito.sensores || ['humedad_suelo', 'ph', 'ec', 'valvula'])],
    };
    this.cdr.detectChanges();
  }

  cancelarEdicionCircuito(): void {
    this.editandoCircuitoId = null;
    const nextNum = String(this.circuitos.length + 2).padStart(2, '0');
    this.nuevoCircuito = {
      dispositivo_id: `ESP32-${this.usuario.agricultor_id}-${nextNum}`,
      nombre_circuito: 'Circuito 4 — Pimiento Morrón (Invernadero C)',
      sector_id: 'Invernadero Hidropónico C1',
      tipo_cultivo: 'hidroponico',
      ip_asignada: '192.168.1.104',
      tipo: 'ESP32 + Sensores pH/EC/Humedad + Electroválvula Solenoide',
      area_cobertura_m2: 300,
      sensores: ['humedad_suelo', 'ph', 'ec', 'valvula'],
    };
    this.cdr.detectChanges();
  }

  registrarNuevoCircuito(): void {
    if (!this.nuevoCircuito.dispositivo_id.trim() || !this.nuevoCircuito.sector_id.trim()) {
      this.mostrarNotificacion('Completa el ID del ESP32 y el sector de riego.');
      return;
    }

    if (this.editandoCircuitoId) {
      const idEditado = this.editandoCircuitoId;
      this.agroService
        .editarCircuito(idEditado, {
          nombre_circuito: this.nuevoCircuito.nombre_circuito,
          sector_id: this.nuevoCircuito.sector_id,
          tipo_cultivo: this.nuevoCircuito.tipo_cultivo,
          ip_asignada: this.nuevoCircuito.ip_asignada,
          area_cobertura_m2: Number(this.nuevoCircuito.area_cobertura_m2),
          sensores: this.nuevoCircuito.sensores,
        })
        .subscribe({
          next: (act) => {
            this.mostrarNotificacion(`Circuito ${act.dispositivo_id} actualizado. Código .ino regenerado.`);
            this.cancelarEdicionCircuito();
            if (this.codigoInoSeleccionado?.dispositivo_id === idEditado) {
              this.verCodigoArduino(act);
            }
            this.cargarDatos();
          },
          error: (err) => this.mostrarNotificacion(err?.error?.detail || 'No se pudo actualizar el circuito.'),
        });
      return;
    }

    this.agroService.agregarCircuito(this.nuevoCircuito).subscribe({
      next: (creado) => {
        this.mostrarNotificacion(
          `Nuevo circuito ${creado.dispositivo_id} registrado con Token: ${creado.seguridad.token_autenticacion}`,
        );
        const nextNum = String(this.circuitos.length + 2).padStart(2, '0');
        this.nuevoCircuito.dispositivo_id = `ESP32-${this.usuario.agricultor_id}-${nextNum}`;
        this.verCodigoArduino(creado);
        this.cargarDatos();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'No se pudo registrar el circuito.'),
    });
  }

  rotarToken(circuito: DispositivoSeguridad): void {
    this.agroService.rotarTokenCircuito(circuito.dispositivo_id).subscribe({
      next: (act) => {
        this.mostrarNotificacion(
          `Token renovado para ${act.dispositivo_id} y alertas de intrusión reiniciadas a 0.`,
        );
        this.cargarDatos();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al rotar token.'),
    });
  }

  simularIntentoNoAutorizado(circuito: DispositivoSeguridad): void {
    this.agroService.simularIntruso(circuito.dispositivo_id).subscribe({
      next: (act) => {
        this.mostrarNotificacion(
          `Alerta Seguridad: Intento no autorizado bloqueado en ${act.dispositivo_id} (${act.seguridad.intentos_no_autorizados} intentos).`,
        );
        this.cargarDatos();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al simular intruso.'),
    });
  }

  vincularHoneypot(): void {
    if (!this.honeypotForm.vm_ip.trim()) {
      this.mostrarNotificacion('Ingresa la IP de tu máquina virtual con Conpot.');
      return;
    }
    this.agroService.guardarConfigHoneypot(this.honeypotForm).subscribe({
      next: () => {
        this.editandoHoneypot = false;
        this.mostrarNotificacion(`Honeypot Conpot (${this.honeypotForm.vm_ip}) actualizado en tu cuenta.`);
        this.cargarDatos();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al guardar Honeypot.'),
    });
  }

  toggleEditarHoneypot(): void {
    this.editandoHoneypot = !this.editandoHoneypot;
    this.cdr.detectChanges();
  }

  eliminarCircuito(circuito: DispositivoSeguridad): void {
    this.agroService.eliminarCircuito(circuito.dispositivo_id).subscribe({
      next: () => {
        if (this.codigoInoSeleccionado?.dispositivo_id === circuito.dispositivo_id) {
          this.codigoInoSeleccionado = null;
        }
        this.mostrarNotificacion(`Circuito ${circuito.dispositivo_id} eliminado.`);
        this.cargarDatos();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al eliminar circuito.'),
    });
  }

  desvincularHoneypot(): void {
    this.agroService.desvincularHoneypot().subscribe({
      next: () => {
        this.mostrarNotificacion('Honeypot Conpot desvinculado de tu cuenta.');
        this.cargarDatos();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al desvincular Honeypot.'),
    });
  }

  simularSondeoHoneypot(): void {
    this.agroService
      .simularEventoHoneypot({
        ip_origen: '192.168.120.77',
        puerto_destino: 5020,
        protocolo: 'Modbus TCP (Conpot)',
        detalle: 'Sondeo simulado de lectura de bobinas PLC/electroválvulas atrapado en el señuelo Conpot.',
        severidad: 'Crítica',
        ioc_detectado: 'Escaneo Modbus TCP',
      })
      .subscribe({
        next: () => {
          this.mostrarNotificacion('Evento ICS/SCADA registrado en tu AgroSmart Honeypot.');
          this.cargarDatos();
        },
        error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al simular sondeo Honeypot.'),
      });
  }

  verCodigoArduino(circuito: DispositivoSeguridad): void {
    this.agroService.obtenerCodigoIno(circuito.dispositivo_id).subscribe({
      next: (res) => {
        this.codigoInoSeleccionado = res;
        this.cdr.detectChanges();
      },
      error: (err) => this.mostrarNotificacion(err?.error?.detail || 'Error al obtener código .ino.'),
    });
  }

  copiarTexto(texto: string, etiqueta: string): void {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(texto);
    }
    this.mostrarNotificacion(`${etiqueta} copiado al portapapeles.`);
  }

  cerrarSesion(): void {
    this.detenerAutoRefresco();
    this.agroService.logout();
    this.dashboardData = null;
    this.circuitos = [];
    this.lecturas = [];
    this.rutinas = [];
    this.bitacoras = [];
    this.honeypotData = null;
    this.honeypotEventos = [];
    this.codigoInoSeleccionado = null;
    this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
