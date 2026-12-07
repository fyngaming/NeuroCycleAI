import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, X, ChevronRight } from 'lucide-react';
import { genAI } from '../../services/gemini';
import type { UserData } from '../../types';

interface ChatMessage {
  role: 'user' | 'bot';
  text: string;
}

export const NeuroBot: React.FC<{ userData: UserData }> = ({ userData }) => {
  const [open, setOpen] = React.useState(false);
  const [messages, setMessages] = React.useState<ChatMessage[]>([
    {
      role: 'bot',
      text: 'Halo ' + (userData.displayName?.split(' ')[0] || 'Kamu') + '! Saya NeuroBot, asisten NeuroCycle. Ada yang bisa saya bantu?',
    },
  ]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const bottomRef = React.useRef<HTMLDivElement>(null);

  const QUICK_REPLIES = [
    'Cara setor sampah?',
    'Cara klaim hadiah?',
    'Bagaimana sistem poin?',
    'Jenis sampah apa saja?',
    'Kenapa setoran saya pending?',
    'Apa itu flagged transaction?',
  ];

  const totalDeposits = userData.depositHistory?.length || 0;
  const totalKg = userData.depositHistory?.reduce((a: number, d: any) => a + (d.totalWeight || 0), 0) || 0;

  const getQuickAnswer = (text: string) => {
    const q = text.toLowerCase();

    if (q.includes('pending') || q.includes('tertunda') || q.includes('belum masuk') || q.includes('menunggu')) {
      return 'Status setoran pending artinya setoranmu sedang menunggu konfirmasi/verifikasi dari petugas bank sampah mitra. Pastikan foto bukti sudah jelas. Setelah petugas mengklik konfirmasi, NeuroPoints akan otomatis bertambah ke akunmu.';
    }
    if (q.includes('flagged') || q.includes('curiga') || q.includes('tinjau') || q.includes('anomali')) {
      return 'Status Flagged berarti sistem mendeteksi hal yang perlu ditinjau admin (seperti berat tidak wajar atau perbedaan foto). Jangan khawatir, transaksi tetap aman dan akan diproses secara manual oleh admin.';
    }
    if (q.includes('bank sampah mana') || q.includes('lokasi') || q.includes('mitra mana') || (q.includes('pilih') && q.includes('bank sampah')) || (q.includes('tersedia') && q.includes('bank sampah'))) {
      return 'Untuk melihat daftar Bank Sampah mitra yang tersedia dan memilihnya, buka menu "Lokasi" pada navigasi bawah. Kamu bisa memilih bank sampah terdekat, melihat alamat lengkap, jam operasional, dan nomor kontak pengelolanya.';
    }
    if (q.includes('kapan') || q.includes('jadwal') || q.includes('jam buka') || q.includes('hari apa') || q.includes('operasional')) {
      return 'Kamu bisa menyetorkan sampah kapan saja sesuai jadwal operasional mitra/bank sampah terdaftar di kotamu (umumnya Senin–Sabtu pukul 08.00–16.00). Cek daftar dan lokasi mitra terdekat di menu "Lokasi" pada navigasi bawah.';
    }
    if (q.includes('apa saja') || q.includes('jenis sampah') || q.includes('bisa disetor') || q.includes('kategori') || q.includes('terima sampah apa')) {
      return 'Sampah yang diterima meliputi: 1) Plastik (botol PET, gelas, emberan), 2) Kertas & Kardus, 3) Logam & Aluminium, 4) Kaca/Botol kaca, 5) Minyak jelantah, dan 6) Limbah elektronik kecil. Pastikan sampah dalam kondisi kering dan sudah dipilah ya!';
    }
    if (q.includes('setor') || q.includes('setoran') || q.includes('menyetor') || q.includes('prosedur') || q.includes('langkah')) {
      return 'Cara setor sampah: 1) Pilah sampah di rumah, 2) Kunjungi Bank Sampah terdaftar (lihat menu Lokasi), 3) Tunjukkan QR Token akunmu ke petugas atau scan QR mitra, 4) Timbang dan foto bukti setoran. Petugas akan memvalidasi dan poinmu langsung masuk!';
    }
    if (q.includes('klaim') || q.includes('hadiah') || q.includes('reward') || q.includes('tukar poin') || q.includes('redeem')) {
      return 'Untuk menukar hadiah: Buka menu Tukar Poin / Hadiah, pilih voucher atau merchandise yang kamu inginkan, lalu klik Tukar. Pengajuan penukaran akan diverifikasi oleh admin sebelum voucher dikirimkan.';
    }
    if (q.includes('poin') || q.includes('neuropoints') || q.includes('saldo') || q.includes('np')) {
      return `Saldo NeuroPoints kamu saat ini adalah ${userData.points.toLocaleString()} NP. Kamu bisa dapat poin dari: scan deteksi AI sampah, setor sampah ke bank sampah, dan menyelesaikan misi harian!`;
    }
    if (q.includes('misi') || q.includes('level') || q.includes('streak')) {
      return `Level kamu saat ini: "${userData.level}" dengan streak ${userData.streak} hari. Selesaikan misi harian di menu Misi setiap hari untuk mendapatkan bonus NeuroPoints dan menjaga streak apimu tetap menyala!`;
    }
    return '';
  };

  const getGeminiFallbackMessage = (text: string, err: unknown) => {
    console.error('NeuroBot error:', err);
    return getQuickAnswer(text) || 'Halo! Saya NeuroBot siap membantu seputar fitur NeuroCycle. Kamu bisa menanyakan jadwal setor, jenis sampah yang diterima, cara tukar hadiah, atau alasan status setoran pending.';
  };

  const buildPrompt = (text: string) => {
    const recentHistory = [
      ...messages.slice(-6),
      { role: 'user' as const, text },
    ]
      .map((msg) => `${msg.role === 'user' ? 'User' : 'NeuroBot'}: ${msg.text}`)
      .join('\n');

    return (
      'Kamu adalah NeuroBot, asisten AI resmi dari aplikasi NeuroCycle (aplikasi pemilahan dan daur ulang sampah cerdas berbasis AI di Indonesia).\n\n' +
      'Pedoman Jawaban:\n' +
      '- Jawablah secara spesifik dan relevan terhadap apa yang ditanyakan user.\n' +
      '- Jika user bertanya tentang waktu/jadwal setor: jelaskan bahwa setoran mengikuti jam operasional mitra bank sampah (Senin-Sabtu 08.00-16.00) dan arahkan cek menu Lokasi.\n' +
      '- Jika user bertanya kenapa pending: jelaskan bahwa petugas mitra sedang memverifikasi fisik setoran dan foto bukti, dan poin akan masuk setelah disetujui.\n' +
      '- Jika user bertanya jenis sampah: sebutkan Plastik, Kertas, Kardus, Logam/Aluminium, Kaca, dan jelaskan harus bersih/kering.\n' +
      '- Jika user bertanya cara setor: jelaskan langkahnya (pilah, bawa ke bank sampah, scan QR/token, timbang, tunggu verifikasi).\n' +
      '- Gunakan Bahasa Indonesia yang ramah, ringkas, padat, dan mudah dipahami (maksimal 3-4 kalimat).\n\n' +
      'Informasi Pengguna:\n' +
      `- Nama: ${userData.displayName || 'Pengguna'}\n` +
      `- Saldo Poin: ${userData.points.toLocaleString()} NeuroPoints\n` +
      `- Level: ${userData.level}\n` +
      `- Streak Aktif: ${userData.streak} hari\n` +
      `- Total Setoran: ${totalDeposits} kali (${totalKg.toFixed(1)} kg)\n\n` +
      'Riwayat Percakapan:\n' +
      `${recentHistory}\n\n` +
      'Pertanyaan Pengguna Saat Ini:\n' +
      text
    );
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);

    const FALLBACK_MODELS = [
      'gemini-3.5-flash-lite',
      'gemini-flash-latest',
      'gemini-3.5-flash',
      'gemini-3.7-flash',
    ];

    let replySuccess = false;
    let lastError: unknown = null;

    const withTimeout = <T,>(promise: Promise<T>, ms: number = 4000): Promise<T> =>
      Promise.race([
        promise,
        new Promise<T>((_, reject) => setTimeout(() => reject(new Error('TIMEOUT')), ms)),
      ]);

    for (const modelName of FALLBACK_MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            maxOutputTokens: 250,
            temperature: 0.7,
          },
        });
        const promptText = buildPrompt(text);
        const result = await withTimeout(model.generateContent(promptText), 4500);
        const rawText = result.response.text().trim();
        if (rawText) {
          setMessages((prev) => [...prev, { role: 'bot', text: rawText }]);
          replySuccess = true;
          break;
        }
      } catch (err) {
        lastError = err;
        console.warn(`NeuroBot model ${modelName} gagal/timeout, mencoba alternatif...`, err);
      }
    }

    if (!replySuccess) {
      setMessages((prev) => [...prev, { role: 'bot', text: getGeminiFallbackMessage(text, lastError) }]);
    }
    setLoading(false);
  };

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  return (
    <>
      {!open && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setOpen(true)}
          className="fixed bottom-28 md:bottom-8 right-4 md:right-8 z-90 w-14 h-14 bg-gradient-to-tr from-emerald-600 to-teal-500 text-white rounded-full shadow-xl shadow-emerald-600/30 border-2 border-white/80 flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-all"
        >
          <Sparkles size={24} />
        </motion.button>
      )}

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25 }}
            className="fixed bottom-24 md:bottom-24 right-4 left-4 md:left-auto md:right-8 md:w-[420px] z-90 bg-white rounded-4xl shadow-2xl border border-stone-100 flex flex-col overflow-hidden"
            style={{ maxHeight: '70vh' }}
          >
            <div className="flex items-center justify-between px-5 py-4 bg-emerald-600 text-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-white/20 rounded-2xl flex items-center justify-center">
                  <Sparkles size={18} />
                </div>
                <div>
                  <p className="font-black text-sm">NeuroBot</p>
                  <p className="text-[10px] text-emerald-100 font-bold uppercase tracking-widest">Asisten NeuroCycle</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {msg.role === 'bot' && (
                    <div className="w-7 h-7 bg-emerald-100 rounded-xl flex items-center justify-center mr-2 shrink-0 mt-1">
                      <Sparkles size={14} className="text-emerald-600" />
                    </div>
                  )}
                  <div
                    className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-emerald-600 text-white rounded-br-sm'
                        : 'bg-stone-100 text-stone-800 rounded-bl-sm'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="w-7 h-7 bg-emerald-100 rounded-xl flex items-center justify-center mr-2 shrink-0">
                    <Sparkles size={14} className="text-emerald-600" />
                  </div>
                  <div className="bg-stone-100 px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1 items-center">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
                        className="w-1.5 h-1.5 bg-stone-400 rounded-full"
                      />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {messages.length === 1 && (
              <div className="px-4 pb-2 flex flex-wrap gap-2">
                {QUICK_REPLIES.map((q) => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q)}
                    className="px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-full text-xs font-bold border border-emerald-100 hover:bg-emerald-100 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div className="px-4 py-3 border-t border-stone-100 flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendMessage(input)}
                placeholder="Tanya sesuatu..."
                className="flex-1 bg-stone-50 border border-stone-200 rounded-2xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-400"
              />
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim() || loading}
                className="w-10 h-10 bg-emerald-600 text-white rounded-2xl flex items-center justify-center disabled:opacity-30 active:scale-95 transition-all"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default NeuroBot;
