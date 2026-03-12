import React from 'react';
import { 
  Home, 
  Calendar, 
  FileText, 
  Users, 
  Settings, 
  ChevronRight, 
  Clock, 
  CalendarDays,
  TrendingUp,
  Download,
  Search,
  UserPlus,
  Edit2,
  Trash2,
  MoreVertical,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  Sun,
  Sunrise,
  Moon,
  Camera,
  Upload,
  LogOut,
  Lock,
  Mail
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Toaster, toast } from 'sonner';
import { v4 as uuidv4 } from 'uuid';
import { 
  cn, 
  fetchDoctors, 
  fetchShifts, 
  fetchStats,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  createShift,
  updateShift,
  deleteShift,
  fetchActiveDoctor,
  setActiveDoctor,
  login,
  logout,
  fetchMe
} from './utils';
import { Shift, ShiftType, Doctor } from './types';

// --- Components ---

const formatDate = (dateStr: string) => {
  try {
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return dateStr;
    const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  } catch (e) {
    return dateStr;
  }
};

const AvatarGroup = ({ users, limit = 3 }: { users: any[], limit?: number }) => {
  const displayUsers = users.slice(0, limit);
  const remaining = users.length - limit;

  return (
    <div className="flex -space-x-2 overflow-hidden">
      {displayUsers.map((user, i) => (
        <img
          key={i}
          className="inline-block h-8 w-8 rounded-full ring-2 ring-white"
          src={user.avatar}
          alt={user.name}
          referrerPolicy="no-referrer"
        />
      ))}
      {remaining > 0 && (
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold ring-2 ring-white">
          +{remaining}
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value, subValue, progress, color = "primary" }: any) => (
  <div className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm border border-slate-100">
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="text-2xl font-bold mt-1">
        {value}
        {subValue && <span className="text-sm font-normal text-slate-400"> {subValue}</span>}
      </p>
    </div>
    {progress !== undefined && (
      <div className="mt-4 flex items-center gap-2">
        <div className="h-1.5 flex-1 rounded-full bg-slate-100 overflow-hidden">
          <div 
            className={cn("h-full transition-all duration-500", color === "primary" ? "bg-primary" : "bg-secondary")} 
            style={{ width: `${progress}%` }} 
          />
        </div>
        <span className={cn("text-xs font-bold", color === "primary" ? "text-primary" : "text-secondary")}>{progress}%</span>
      </div>
    )}
  </div>
);

const ShiftCard = ({ shift, activeDoctorId }: { shift: Shift, activeDoctorId?: string }) => {
  const colleagues = shift.team?.filter(d => d.id !== activeDoctorId) || [];

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-100">
      <div className="p-4">
        <div className="flex justify-between items-start">
          <div>
            <div className="inline-flex mb-2 rounded-lg bg-primary/10 px-2 py-1">
              <p className="text-[10px] font-bold text-primary uppercase">PRÓXIMO PLANTÃO</p>
            </div>
            <h3 className="text-base font-bold">{shift.unit}</h3>
            <p className="text-sm text-slate-500">{shift.floor}</p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold text-slate-600 uppercase">
            {shift.type === 'T1' ? 'Manhã' : shift.type === 'T2' ? 'Tarde' : 'Noite'}
          </span>
        </div>
        <div className="mt-4 flex items-center gap-4 text-sm text-slate-600">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-primary" />
            <span>{shift.startTime} - {shift.endTime}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CalendarDays className="w-4 h-4 text-primary" />
            <span>{formatDate(shift.date)}</span>
          </div>
        </div>
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">VOCÊ TRABALHARÁ COM</p>
          <div className="flex items-center gap-2">
            <AvatarGroup users={colleagues} />
            <p className="text-[10px] font-medium text-slate-500">
              {colleagues.length > 0 
                ? colleagues.map(c => c.name.split(' ')[0]).join(', ')
                : 'Nenhum colega escalado'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Screens ---

interface HomeScreenProps {
  activeDoctor: Doctor | null;
  nextShift: Shift | null;
  totalHours: number;
  weeklyShifts: string[];
  onViewCalendar: () => void;
}

const HomeScreen = ({ 
  activeDoctor, 
  nextShift, 
  totalHours, 
  weeklyShifts,
  onViewCalendar 
}: HomeScreenProps) => {
  const goalHours = 160;
  const progress = Math.min(Math.round((totalHours / goalHours) * 100), 100);

  // Get next 7 days for the weekly view
  const weekDays = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;
    
    return {
      day: d.toLocaleDateString('pt-BR', { weekday: 'short' }).toUpperCase().replace('.', ''),
      date: d.getDate().toString(),
      fullDate: dateStr,
      active: weeklyShifts.includes(dateStr)
    };
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-6"
    >
      <section className="grid grid-cols-2 gap-4">
        <StatCard 
          label="HORAS FEITAS" 
          value={Math.floor(totalHours).toString()} 
          subValue={`/ ${goalHours}h`} 
          progress={progress} 
        />
        <div className="flex flex-col items-center justify-center rounded-2xl bg-primary text-white p-4 shadow-md">
          <div className="relative flex items-center justify-center">
            <svg className="h-16 w-16 transform -rotate-90">
              <circle className="text-white/20" cx="32" cy="32" fill="transparent" r="28" stroke="currentColor" strokeWidth="6" />
              <circle 
                className="text-white transition-all duration-1000" 
                cx="32" 
                cy="32" 
                fill="transparent" 
                r="28" 
                stroke="currentColor" 
                strokeDasharray="175.9" 
                strokeDashoffset={175.9 - (175.9 * progress / 100)} 
                strokeWidth="6" 
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-xs font-bold">{progress}%</span>
          </div>
          <p className="mt-2 text-center text-[10px] font-bold uppercase tracking-tighter opacity-90">CARGA HORÁRIA</p>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold tracking-tight">Próximo Plantão</h2>
          <button onClick={onViewCalendar} className="text-primary text-sm font-semibold">Calendário</button>
        </div>
        {nextShift ? (
          <ShiftCard 
            shift={nextShift} 
            activeDoctorId={activeDoctor?.id}
          />
        ) : (
          <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-slate-200 text-slate-400 text-sm">
            Nenhum plantão agendado
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold tracking-tight">Sua Escala (Próximos Dias)</h2>
        </div>
        <div className="flex justify-between items-center bg-white p-3 rounded-2xl border border-slate-100 shadow-sm">
          {weekDays.map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1 p-2 rounded-lg">
              <span className="text-[10px] font-bold text-slate-400 uppercase">{d.day}</span>
              <span className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-all",
                d.active ? "bg-primary text-white shadow-sm scale-110" : "text-slate-600"
              )}>
                {d.date}
              </span>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
};

const CalendarScreen = ({ shifts, selectedDate, onSelectDate, onExport, key }: { shifts: Shift[], selectedDate: Date, onSelectDate: (date: Date) => void, onExport: () => void, key?: string }) => {
  const [currentMonth, setCurrentMonth] = React.useState(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));

  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay();

  const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

  const monthName = currentMonth.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  // Helper to check if a shift is on a specific day
  const getShiftsForDay = (day: number) => {
    const year = currentMonth.getFullYear();
    const month = String(currentMonth.getMonth() + 1).padStart(2, '0');
    const dayStr = String(day).padStart(2, '0');
    const dateStr = `${year}-${month}-${dayStr}`;
    return shifts.filter(s => s.date === dateStr);
  };

  const selectedShifts = getShiftsForDay(selectedDate.getDate());

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex flex-col gap-6"
    >
      <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-100">
        <div className="flex items-center gap-2">
          <button onClick={prevMonth} className="p-2 rounded-lg hover:bg-slate-50"><ChevronLeft className="w-5 h-5" /></button>
          <h2 className="text-lg font-bold capitalize">{monthName}</h2>
          <button onClick={nextMonth} className="p-2 rounded-lg hover:bg-slate-50"><ChevronRight className="w-5 h-5" /></button>
        </div>
        <button 
          onClick={onExport}
          className="flex items-center gap-2 px-4 py-2 bg-secondary text-white rounded-xl text-xs font-bold hover:bg-secondary/90 transition-colors"
        >
          <Download className="w-4 h-4" /> Exportar Escala
        </button>
      </div>

      <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
        <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 border border-blue-100 rounded-full">
          <Sun className="w-3 h-3 text-blue-600" />
          <span className="text-[10px] font-bold text-blue-700">T1: Manhã</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-orange-50 border border-orange-100 rounded-full">
          <Sunrise className="w-3 h-3 text-orange-600" />
          <span className="text-[10px] font-bold text-orange-700">T2: Tarde</span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-full">
          <Moon className="w-3 h-3 text-indigo-600" />
          <span className="text-[10px] font-bold text-indigo-700">T3: Noite</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-100">
          {['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'].map(d => (
            <div key={d} className="py-3 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: firstDayOfMonth }).map((_, i) => (
            <div key={`empty-${i}`} className="h-20 border-r border-b border-slate-50 bg-slate-50/30" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const isSelected = selectedDate.getDate() === day && selectedDate.getMonth() === currentMonth.getMonth() && selectedDate.getFullYear() === currentMonth.getFullYear();
            const dayShifts = getShiftsForDay(day);
            
            return (
              <div 
                key={day} 
                onClick={() => onSelectDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day))}
                className={cn(
                  "h-20 border-r border-b border-slate-50 p-2 relative cursor-pointer hover:bg-slate-50 transition-colors",
                  isSelected && "bg-primary/5 ring-1 ring-inset ring-primary"
                )}
              >
                <span className={cn("text-xs font-bold", isSelected ? "text-primary" : "text-slate-400")}>{day}</span>
                <div className="mt-1 flex flex-col gap-0.5">
                  {dayShifts.some(s => s.type === 'T1') && <div className="h-1 w-full bg-blue-400 rounded-full" />}
                  {dayShifts.some(s => s.type === 'T2') && <div className="h-1 w-full bg-orange-400 rounded-full" />}
                  {dayShifts.some(s => s.type === 'T3') && <div className="h-1 w-full bg-indigo-400 rounded-full" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-primary/5 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold">
              {selectedDate.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </h3>
            <p className="text-xs text-slate-500">Detalhes da Escala</p>
          </div>
          <span className="bg-secondary text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase">
            {selectedShifts.length} {selectedShifts.length === 1 ? 'PLANTÃO ATIVO' : 'PLANTÕES ATIVOS'}
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {selectedShifts.length > 0 ? selectedShifts.map((s, i) => (
            <div key={i} className="p-4 flex flex-col gap-3">
              <div className="flex items-center gap-4">
                <div className={cn(
                  "flex-shrink-0 w-12 h-12 rounded-xl flex flex-col items-center justify-center border",
                  s.type === 'T1' ? "bg-blue-50 text-blue-600 border-blue-100" :
                  s.type === 'T2' ? "bg-orange-50 text-orange-600 border-orange-100" :
                  "bg-indigo-50 text-indigo-600 border-indigo-100"
                )}>
                  {s.type === 'T1' ? <Sun className="w-4 h-4" /> : s.type === 'T2' ? <Sunrise className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span className="text-[8px] font-bold">{s.type}</span>
                </div>
                <div className="flex-grow">
                  <h4 className="text-sm font-bold">{s.unit}</h4>
                  <p className="text-[10px] text-slate-500">{s.floor}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold">{s.startTime} - {s.endTime}</p>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">{s.status}</p>
                </div>
              </div>
              
              <div className="flex flex-col gap-2 pl-16">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Equipe Escalada</p>
                <div className="flex flex-wrap gap-2">
                  {s.team && s.team.length > 0 ? s.team.map(doc => (
                    <div key={doc.id} className="flex items-center gap-2 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
                      <img src={doc.avatar} className="w-5 h-5 rounded-full object-cover" alt={doc.name} referrerPolicy="no-referrer" />
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold">
                          {doc.gender === 'F' ? 'Dra.' : 'Dr.'} {doc.name}
                        </span>
                        <span className="text-[8px] text-slate-500">{doc.specialty}</span>
                      </div>
                    </div>
                  )) : (
                    <p className="text-[10px] text-slate-400 italic">Nenhum médico escalado</p>
                  )}
                </div>
              </div>
            </div>
          )) : (
            <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Calendar className="w-8 h-8 opacity-20" />
              <p className="text-sm font-medium">Nenhum plantão para este dia</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

const DoctorsScreen = ({ doctors, onAdd, onEdit, onDelete, key }: { doctors: Doctor[], onAdd: () => void, onEdit: (doc: Doctor) => void, onDelete: (id: string) => void, key?: string }) => {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filter, setFilter] = React.useState('Todos');

  const filteredDoctors = doctors.filter(doc => {
    const matchesSearch = doc.name.toLowerCase().includes(searchTerm.toLowerCase()) || doc.crm.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'Todos' || 
      (filter === 'Disponível' && doc.status === 'available') ||
      (filter === 'Em Plantão' && doc.status === 'on-shift');
    return matchesSearch && matchesFilter;
  });

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex flex-col gap-4"
    >
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 h-12 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-primary/50 outline-none" 
            placeholder="Buscar por nome ou CRM" 
          />
        </div>
        <button 
          onClick={onAdd}
          className="h-12 w-12 flex items-center justify-center rounded-xl bg-secondary text-white shadow-lg shadow-secondary/20 hover:scale-105 transition-transform"
        >
          <UserPlus className="w-5 h-5" />
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {['Todos', 'Disponível', 'Em Plantão'].map((f) => (
          <button 
            key={f} 
            onClick={() => setFilter(f)}
            className={cn(
              "flex h-9 shrink-0 items-center justify-center px-4 rounded-full text-xs font-bold transition-colors",
              filter === f ? "bg-secondary text-white" : "bg-white border border-slate-200 text-slate-600"
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {filteredDoctors.length > 0 ? filteredDoctors.map((doc) => (
          <div key={doc.id} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between group">
            <div className="flex items-center gap-4">
              <div className="relative">
                <img src={doc.avatar} className="w-14 h-14 rounded-full border-2 border-slate-100 object-cover" alt={doc.name} referrerPolicy="no-referrer" />
                <span className={cn(
                  "absolute bottom-0 right-0 w-4 h-4 border-2 border-white rounded-full",
                  doc.status === 'available' ? "bg-green-500" : doc.status === 'on-shift' ? "bg-orange-500" : "bg-slate-300"
                )} />
              </div>
              <div>
                <h3 className="font-bold text-sm">
                  {doc.gender === 'F' ? 'Dra.' : 'Dr.'} {doc.name}
                </h3>
                <p className="text-[10px] text-slate-500 font-medium">CRM: {doc.crm} • {doc.specialty}</p>
                <span className={cn(
                  "inline-flex items-center mt-1 px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider",
                  doc.status === 'available' ? "bg-green-100 text-green-700" : doc.status === 'on-shift' ? "bg-orange-100 text-orange-700" : "bg-slate-100 text-slate-600"
                )}>
                  {doc.status === 'available' ? 'Disponível' : doc.status === 'on-shift' ? 'Ocupado' : 'Fora de Serviço'}
                </span>
              </div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => onEdit(doc)} className="p-2 text-slate-400 hover:text-primary"><Edit2 className="w-4 h-4" /></button>
              <button onClick={() => onDelete(doc.id)} className="p-2 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        )) : (
          <div className="p-12 text-center text-slate-400">Nenhum médico encontrado</div>
        )}
      </div>
    </motion.div>
  );
};

const ReportsScreen = ({ onExport, key }: { onExport: (data: any) => void, key?: string }) => {
  const [selectedMonth, setSelectedMonth] = React.useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [stats, setStats] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      try {
        const data = await fetchStats(selectedMonth);
        setStats(data);
      } catch (error) {
        toast.error('Erro ao carregar estatísticas');
      } finally {
        setLoading(false);
      }
    };
    loadStats();
  }, [selectedMonth]);

  const changeMonth = (delta: number) => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const date = new Date(year, month - 1 + delta, 1);
    const newYear = date.getFullYear();
    const newMonth = String(date.getMonth() + 1).padStart(2, '0');
    setSelectedMonth(`${newYear}-${newMonth}`);
  };

  const monthLabel = (() => {
    const [year, month] = selectedMonth.split('-').map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  })();

  if (loading || !stats) return <div className="p-12 text-center text-slate-400">Carregando relatórios...</div>;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col gap-6"
    >
      <section className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base">Selecionar Período</h3>
          <Calendar className="w-5 h-5 text-secondary" />
        </div>
        <div className="bg-slate-50 p-3 rounded-xl flex items-center justify-between mb-2">
          <button onClick={() => changeMonth(-1)}><ChevronLeft className="w-4 h-4 text-slate-400" /></button>
          <span className="text-sm font-bold capitalize">{monthLabel}</span>
          <button onClick={() => changeMonth(1)}><ChevronRight className="w-4 h-4 text-slate-400" /></button>
        </div>
      </section>

      <section className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <div className="mb-6">
          <p className="text-xs font-medium text-slate-500">Total de Horas Trabalhadas</p>
          <div className="flex items-baseline gap-2">
            <h2 className="text-3xl font-bold">{stats.totalHours}h</h2>
            <span className="text-emerald-500 text-xs font-bold flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" /> {stats.growth}%
            </span>
          </div>
        </div>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.weekly}>
              <Bar dataKey="hours" fill="#ec5b13" radius={[4, 4, 0, 0]} />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 8, fontWeight: 700, fill: '#94a3b8' }} />
              <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/30">
          <h3 className="font-bold text-sm">Horas por Médico</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-slate-400 text-[10px] font-bold uppercase border-b border-slate-50">
                <th className="px-4 py-3">MÉDICO</th>
                <th className="px-4 py-3 text-right">TOTAL HORAS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {stats.doctorHours.map((d: any) => (
                <tr key={d.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-4 py-3 text-xs font-bold">{d.name}</td>
                  <td className="px-4 py-3 text-xs font-bold text-right text-primary">{d.hours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <button 
        onClick={() => onExport(stats)}
        className="w-full bg-secondary hover:bg-secondary/90 text-white font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-3 transition-all active:scale-95"
      >
        <Download className="w-5 h-5" /> Exportar para Excel (.csv)
      </button>
    </motion.div>
  );
};

const AdminScreen = ({ shifts, doctors, activeDoctorId, onSetActiveDoctor, onCreateShift, onEditShift, onDeleteShift, key }: { shifts: Shift[], doctors: Doctor[], activeDoctorId?: string, onSetActiveDoctor: (id: string) => void, onCreateShift: () => void, onEditShift: (s: Shift) => void, onDeleteShift: (id: string) => void, key?: string }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex flex-col gap-6"
  >
    <div className="flex flex-col gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
      <div className="flex flex-col gap-2">
        <label className="text-[10px] font-bold text-slate-400 uppercase">Usuário Ativo (Simular Login)</label>
        <select 
          value={activeDoctorId} 
          onChange={(e) => onSetActiveDoctor(e.target.value)}
          className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50 text-sm font-bold"
        >
          {doctors.map(doc => (
            <option key={doc.id} value={doc.id}>{doc.gender === 'F' ? 'Dra.' : 'Dr.'} {doc.name}</option>
          ))}
        </select>
      </div>
      <div className="h-px bg-slate-100 my-2" />
      <button 
        onClick={onCreateShift}
        className="w-full bg-secondary text-white py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-secondary/90 transition-colors"
      >
        <Sunrise className="w-4 h-4" /> Criar Plantão
      </button>
    </div>

    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
        <h2 className="font-bold text-sm">Gerenciar Plantões</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-slate-400 text-[10px] font-bold uppercase border-b border-slate-50">
              <th className="px-4 py-3">UNIDADE</th>
              <th className="px-4 py-3">STATUS</th>
              <th className="px-4 py-3">AÇÃO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {shifts.map((row, i) => (
              <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-4">
                  <div className="flex flex-col">
                    <span className="font-bold text-xs">{row.unit}</span>
                    <span className="text-[8px] text-slate-400">{formatDate(row.date)} • {row.startTime} - {row.endTime}</span>
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className={cn(
                    "inline-flex items-center px-2 py-0.5 rounded-full text-[8px] font-bold ring-1",
                    row.status === 'understaffed' ? "bg-red-50 text-red-600 ring-red-100" :
                    row.status === 'stable' ? "bg-green-50 text-green-600 ring-green-100" :
                    "bg-orange-50 text-orange-600 ring-orange-100"
                  )}>
                    {row.status.toUpperCase()}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <div className="flex items-center gap-2">
                    <button onClick={() => onEditShift(row)} className="text-primary text-[10px] font-bold hover:underline">ESCALAR</button>
                    <div className="flex gap-1 border-l border-slate-100 pl-2 ml-1">
                      <button onClick={() => onEditShift(row)} className="p-1.5 text-slate-400 hover:text-primary"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => onDeleteShift(row.id)} className="p-1.5 text-slate-400 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </motion.div>
);

// --- Main App ---

const LoginScreen = ({ onLogin }: { onLogin: (credentials: any) => Promise<void> }) => {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onLogin({ email, password });
    } catch (error: any) {
      toast.error(error.message || 'Erro ao entrar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-light flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white rounded-3xl p-8 shadow-xl border border-slate-100"
      >
        <div className="flex flex-col items-center mb-8">
          <div className="size-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">EscalaMédica</h1>
          <p className="text-slate-500 text-sm">Entre para gerenciar sua escala</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">E-mail</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                required 
                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Senha</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required 
                className="w-full pl-11 pr-4 py-3.5 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-primary/50 transition-all"
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-4 bg-primary text-white font-bold rounded-2xl shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 mt-2"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <p className="mt-8 text-center text-[10px] text-slate-400 font-medium">
          Acesso restrito a administradores autorizados.
        </p>
      </motion.div>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = React.useState('home');
  const [user, setUser] = React.useState<any>(null);
  const [doctors, setDoctors] = React.useState<Doctor[]>([]);
  const [shifts, setShifts] = React.useState<Shift[]>([]);
  const [stats, setStats] = React.useState<any>(null);
  const [activeDoctor, setActiveDoctorState] = React.useState<Doctor | null>(null);
  const [loading, setLoading] = React.useState(true);
  
  // Modal states
  const [showDoctorModal, setShowDoctorModal] = React.useState(false);
  const [editingDoctor, setEditingDoctor] = React.useState<Doctor | null>(null);
  const [showShiftModal, setShowShiftModal] = React.useState(false);
  const [editingShift, setEditingShift] = React.useState<Shift | null>(null);
  const [selectedDoctorIds, setSelectedDoctorIds] = React.useState<string[]>([]);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);

  const [selectedDate, setSelectedDate] = React.useState(new Date());
  const [selectedShiftDate, setSelectedShiftDate] = React.useState<string>(new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }));

  React.useEffect(() => {
    const checkAuth = async () => {
      try {
        const me = await fetchMe();
        setUser(me);
      } catch (error) {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const loadData = async () => {
    try {
      const [docsData, shiftsData, statsData, activeDocData] = await Promise.all([
        fetchDoctors(),
        fetchShifts(),
        fetchStats(),
        fetchActiveDoctor()
      ]);
      setDoctors(docsData);
      setShifts(shiftsData);
      setStats(statsData);
      setActiveDoctorState(activeDocData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const handleSaveDoctor = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const name = formData.get('name') as string;
    
    const data = {
      name: name,
      crm: formData.get('crm') as string,
      specialty: formData.get('specialty') as string,
      gender: formData.get('gender') as 'M' | 'F',
      status: 'available' as const,
      avatar: avatarPreview || editingDoctor?.avatar || `https://picsum.photos/seed/${name || Date.now()}/200`
    };

    try {
      if (editingDoctor) {
        await updateDoctor(editingDoctor.id, data);
        toast.success('Médico atualizado!');
      } else {
        await createDoctor({ id: uuidv4(), ...data });
        toast.success('Médico cadastrado!');
      }
      setShowDoctorModal(false);
      setEditingDoctor(null);
      setAvatarPreview(null);
      await loadData();
    } catch (error: any) {
      toast.error(error.message || 'Erro ao salvar médico');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteDoctor = async (id: string) => {
    try {
      await deleteDoctor(id);
      toast.success('Médico excluído');
      await loadData();
    } catch (error: any) {
      toast.error(error.message || 'Erro ao excluir médico');
    }
  };

  const handleCreateShift = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const rawDate = formData.get('date') as string;
    const type = formData.get('type') as ShiftType;
    
    // Default times based on type if not provided
    const defaultTimes = {
      'T1': { start: '07:00', end: '13:00' },
      'T2': { start: '13:00', end: '19:00' },
      'T3': { start: '19:00', end: '07:00' }
    };

    const data = {
      unit: formData.get('unit') as string,
      floor: formData.get('floor') as string,
      type: type,
      startTime: (formData.get('startTime') as string) || defaultTimes[type].start,
      endTime: (formData.get('endTime') as string) || defaultTimes[type].end,
      date: rawDate || new Date().toISOString().slice(0, 10),
      status: formData.get('status') as any || 'stable',
      doctorIds: selectedDoctorIds
    };

    try {
      if (editingShift) {
        await updateShift(editingShift.id, data);
        toast.success('Plantão atualizado!');
      } else {
        await createShift({ id: uuidv4(), ...data });
        toast.success('Plantão criado!');
      }
      setShowShiftModal(false);
      setEditingShift(null);
      setSelectedDoctorIds([]);
      await loadData();
    } catch (error: any) {
      toast.error(error.message || 'Erro ao salvar plantão');
    }
  };

  const handleDeleteShift = async (id: string) => {
    try {
      await deleteShift(id);
      toast.success('Plantão excluído');
      await loadData();
    } catch (error: any) {
      toast.error(error.message || 'Erro ao excluir plantão');
    }
  };

  const activeDoctorShifts = React.useMemo(() => {
    if (!activeDoctor) return [];
    return shifts.filter(s => s.team?.some(d => d.id === activeDoctor.id));
  }, [shifts, activeDoctor]);

  const nextShiftForActive = React.useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;
    const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    return [...activeDoctorShifts]
      .filter(s => {
        if (s.date > todayStr) return true;
        if (s.date === todayStr) {
          // Se for hoje, verifica se o plantão ainda não terminou
          return s.endTime > currentTimeStr;
        }
        return false;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.startTime.localeCompare(b.startTime);
      })[0] || null;
  }, [activeDoctorShifts]);

  const totalHoursForActive = React.useMemo(() => {
    return activeDoctorShifts.reduce((acc, s) => {
      const [startH, startM] = s.startTime.split(':').map(Number);
      const [endH, endM] = s.endTime.split(':').map(Number);
      let diff = (endH + endM/60) - (startH + startM/60);
      if (diff < 0) diff += 24;
      return acc + diff;
    }, 0);
  }, [activeDoctorShifts]);

  const weeklyShiftsForActive = React.useMemo(() => {
    return activeDoctorShifts.map(s => s.date);
  }, [activeDoctorShifts]);

  const handleExportReports = (reportData: any) => {
    if (!reportData || !reportData.doctorHours) {
      toast.error('Nenhum dado para exportar');
      return;
    }

    const headers = ["Médico", "Total Horas"];
    const rows = reportData.doctorHours.map((d: any) => [d.name, `${d.hours}h`]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map((r: any) => r.join(","))
    ].join("\n");

    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `relatorio_horas_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('Relatório exportado com sucesso!');
  };

  const handleExportCalendar = () => {
    if (shifts.length === 0) {
      toast.error('Nenhum plantão para exportar');
      return;
    }

    const headers = ["Data", "Unidade", "Andar", "Tipo", "Início", "Término", "Equipe"];
    const rows = shifts.map(s => [
      s.date,
      s.unit,
      s.floor,
      s.type === 'T1' ? 'Manhã' : s.type === 'T2' ? 'Tarde' : 'Noite',
      s.startTime,
      s.endTime,
      s.team?.map(d => d.name).join(" | ") || ""
    ]);
    
    const csvContent = [
      headers.join(","),
      ...rows.map(r => r.map(cell => `"${cell}"`).join(","))
    ].join("\n");

    const blob = new Blob(["\ufeff" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `escala_completa_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('Escala exportada com sucesso!');
  };

  const handleSetActiveDoctor = async (doctorId: string) => {
    try {
      await setActiveDoctor(doctorId);
      toast.success('Usuário ativo alterado!');
      loadData();
    } catch (error) {
      toast.error('Erro ao alterar usuário');
    }
  };

  const handleLogin = async (credentials: any) => {
    const data = await login(credentials);
    setUser(data.user);
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setActiveTab('home');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background-light">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-slate-400 animate-pulse">Carregando EscalaMédica...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <Toaster position="top-center" richColors />
        <LoginScreen onLogin={handleLogin} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-background-light pb-24 font-sans">
      <Toaster position="top-center" richColors />
      
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full border-2 border-primary/20 overflow-hidden">
              <img 
                src={activeDoctor?.avatar || "https://lh3.googleusercontent.com/aida-public/AB6AXuDA0KYYJwYUQyxfPNDLpolAnwyQ56phqdgidQJK9nyJ_DDkzltZtTHsED4IGSHzNlm2QjPqlkbakdIufNejyWi16GMlVqVHKsuLIOrRgRNfS2rntcOeDLZjOYJZ5J3dxyns4D_h4ksdaKJRugXXK5yqRtoVT0VJLfJtVvvrZsAE2twMFFwIRcy1mil_pr2ODs8Olju1MNgSfwumYfrFF3ID4mYm-33XXaAea-ZqUhEVtvJCjy9quJ9gHiCE2SPvYwbLCEklPrBeNMs"} 
                alt="Doctor" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <p className="text-[10px] text-slate-500 font-medium">Bem-vindo de volta,</p>
              <h1 className="text-sm font-bold text-slate-900">
                {activeDoctor ? `${activeDoctor.gender === 'F' ? 'Dra.' : 'Dr.'} ${activeDoctor.name}` : 'Visitante'}
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleLogout}
              className="p-2 rounded-xl bg-slate-50 text-slate-400 hover:text-red-500 transition-colors"
              title="Sair"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto p-4">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <HomeScreen 
              activeDoctor={activeDoctor}
              nextShift={nextShiftForActive} 
              totalHours={totalHoursForActive}
              weeklyShifts={weeklyShiftsForActive}
              onViewCalendar={() => setActiveTab('calendar')} 
            />
          )}
          {activeTab === 'calendar' && (
            <CalendarScreen 
              key="calendar" 
              shifts={shifts} 
              selectedDate={selectedDate} 
              onSelectDate={setSelectedDate} 
              onExport={handleExportCalendar}
            />
          )}
          {activeTab === 'doctors' && (
            <DoctorsScreen 
              key="doctors" 
              doctors={doctors} 
              onAdd={() => { setEditingDoctor(null); setAvatarPreview(null); setShowDoctorModal(true); }}
              onEdit={(doc) => { setEditingDoctor(doc); setAvatarPreview(null); setShowDoctorModal(true); }}
              onDelete={handleDeleteDoctor}
            />
          )}
          {activeTab === 'reports' && <ReportsScreen key="reports" onExport={handleExportReports} />}
          {activeTab === 'admin' && (
            <AdminScreen 
              key="admin" 
              shifts={shifts} 
              doctors={doctors}
              activeDoctorId={activeDoctor?.id}
              onSetActiveDoctor={handleSetActiveDoctor}
              onCreateShift={() => { 
                setEditingShift(null); 
                setSelectedDoctorIds([]);
                setShowShiftModal(true); 
              }} 
              onEditShift={(s) => { 
                setEditingShift(s); 
                setSelectedDoctorIds(s.team?.map(d => d.id) || []);
                setShowShiftModal(true); 
              }}
              onDeleteShift={handleDeleteShift}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Modals */}
      <AnimatePresence>
        {(showDoctorModal || showShiftModal) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl"
            >
              {showDoctorModal ? (
                <form onSubmit={handleSaveDoctor} className="flex flex-col gap-4">
                  <h2 className="text-xl font-bold">{editingDoctor ? 'Editar Médico' : 'Novo Médico'}</h2>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Nome Completo</label>
                    <input name="name" defaultValue={editingDoctor?.name} required className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">CRM</label>
                    <input name="crm" defaultValue={editingDoctor?.crm} required className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Especialidade</label>
                    <input name="specialty" defaultValue={editingDoctor?.specialty} required className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Sexo</label>
                    <select name="gender" defaultValue={editingDoctor?.gender || 'M'} className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50">
                      <option value="M">Masculino (Dr.)</option>
                      <option value="F">Feminino (Dra.)</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Foto do Médico</label>
                    <div className="flex items-center gap-4">
                      <div className="size-20 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative group">
                        {(avatarPreview || editingDoctor?.avatar) ? (
                          <img 
                            src={avatarPreview || editingDoctor?.avatar} 
                            alt="Preview" 
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Camera className="w-6 h-6 text-slate-300" />
                        )}
                        <label className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                          <Upload className="w-5 h-5 text-white" />
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={handleFileChange}
                          />
                        </label>
                      </div>
                      <div className="flex-1">
                        <p className="text-[10px] text-slate-500 leading-tight">
                          Clique no ícone para anexar uma foto do seu celular ou computador.
                        </p>
                        <button 
                          type="button"
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = 'image/*';
                            input.onchange = (e: any) => handleFileChange(e);
                            input.click();
                          }}
                          className="mt-2 text-[10px] font-bold text-primary uppercase tracking-wider"
                        >
                          Selecionar Arquivo
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button type="button" onClick={() => setShowDoctorModal(false)} className="flex-1 py-3 font-bold text-slate-400">Cancelar</button>
                    <button type="submit" className="flex-1 py-3 bg-primary text-white font-bold rounded-xl">Salvar</button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleCreateShift} className="flex flex-col gap-4">
                  <h2 className="text-xl font-bold">{editingShift ? 'Editar Plantão' : 'Criar Plantão'}</h2>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Unidade</label>
                    <input name="unit" defaultValue={editingShift?.unit} placeholder="Ex: Pronto Socorro" required className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Andar/Local</label>
                    <input name="floor" defaultValue={editingShift?.floor} placeholder="Ex: 4º Andar" required className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Tipo</label>
                      <select name="type" defaultValue={editingShift?.type} className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50">
                        <option value="T1">Manhã (T1)</option>
                        <option value="T2">Tarde (T2)</option>
                        <option value="T3">Noite (T3)</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Data</label>
                      <input 
                        name="date" 
                        type="date"
                        defaultValue={editingShift?.date || new Date().toISOString().slice(0, 10)}
                        required 
                        className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50" 
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Médicos Escalados</label>
                    <div className="max-h-40 overflow-y-auto bg-slate-50 rounded-xl p-2 border border-slate-100 flex flex-col gap-1">
                      {doctors.length > 0 ? doctors.map(doc => (
                        <label key={doc.id} className="flex items-center gap-3 p-2 hover:bg-white rounded-lg cursor-pointer transition-colors group">
                          <input 
                            type="checkbox" 
                            className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary"
                            checked={selectedDoctorIds.includes(doc.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedDoctorIds([...selectedDoctorIds, doc.id]);
                              } else {
                                setSelectedDoctorIds(selectedDoctorIds.filter(id => id !== doc.id));
                              }
                            }}
                          />
                          <div className="flex items-center gap-2">
                            <img src={doc.avatar} className="w-6 h-6 rounded-full object-cover" alt="" referrerPolicy="no-referrer" />
                            <div className="flex flex-col">
                              <span className="text-xs font-bold group-hover:text-primary transition-colors">
                                {doc.gender === 'F' ? 'Dra.' : 'Dr.'} {doc.name}
                              </span>
                              <span className="text-[8px] text-slate-500">{doc.specialty}</span>
                            </div>
                          </div>
                        </label>
                      )) : (
                        <p className="text-center py-4 text-xs text-slate-400 italic">Nenhum médico cadastrado</p>
                      )}
                    </div>
                    <p className="text-[8px] text-slate-400">Selecione um ou mais médicos para este plantão</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Início</label>
                      <input name="startTime" type="time" defaultValue={editingShift?.startTime} required className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Fim</label>
                      <input name="endTime" type="time" defaultValue={editingShift?.endTime} required className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Status</label>
                    <select name="status" defaultValue={editingShift?.status} className="px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary/50">
                      <option value="stable">Estável</option>
                      <option value="understaffed">Incompleto</option>
                      <option value="reduced">Reduzido</option>
                      <option value="complete">Completo</option>
                    </select>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button type="button" onClick={() => { setShowShiftModal(false); setEditingShift(null); }} className="flex-1 py-3 font-bold text-slate-400">Cancelar</button>
                    <button type="submit" className="flex-1 py-3 bg-primary text-white font-bold rounded-xl">{editingShift ? 'Atualizar' : 'Criar'}</button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-100 px-4 pb-8 pt-3">
        <div className="max-w-2xl mx-auto flex justify-around items-center">
          <NavButton active={activeTab === 'home'} onClick={() => setActiveTab('home')} icon={<Home />} label="Início" />
          <NavButton active={activeTab === 'calendar'} onClick={() => setActiveTab('calendar')} icon={<Calendar />} label="Escala" />
          <NavButton active={activeTab === 'doctors'} onClick={() => setActiveTab('doctors')} icon={<Users />} label="Médicos" />
          <NavButton active={activeTab === 'reports'} onClick={() => setActiveTab('reports')} icon={<FileText />} label="Relatórios" />
          <NavButton active={activeTab === 'admin'} onClick={() => setActiveTab('admin')} icon={<Settings />} label="Admin" />
        </div>
      </nav>
    </div>
  );
}

const NavButton = ({ active, icon, label, onClick }: any) => (
  <button 
    onClick={onClick}
    className={cn(
      "flex flex-col items-center gap-1 transition-all duration-300",
      active ? "text-primary scale-110" : "text-slate-400 hover:text-slate-600"
    )}
  >
    {React.cloneElement(icon, { className: "w-5 h-5" })}
    <span className="text-[8px] font-bold uppercase tracking-widest">{label}</span>
  </button>
);
