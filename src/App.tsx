import React from 'react';
import GameCanvas from './components/GameCanvas';
import { Sparkles, Gamepad2, Info, Eye, Compass, GitMerge, Target } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen bg-[#080b11] text-slate-100 flex flex-col font-sans" id="root_layout_container">
      {/* GLOWING AMBIENT BACKGROUND GLOW */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-sky-500/5 rounded-full filter blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-indigo-500/5 rounded-full filter blur-[150px] pointer-events-none" />

      {/* HEADER BAR */}
      <header className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800/60 sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-cyan-500 to-indigo-600 p-2.5 rounded-xl shadow-lg ring-2 ring-cyan-400/20 shadow-cyan-500/10">
              <Gamepad2 className="text-white" size={24} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="bg-cyan-500/10 border border-cyan-400/20 text-cyan-400 text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">
                  v1.2 Live
                </span>
                <span className="text-[10px] text-slate-400 font-mono tracking-wider">2D PHYSICS ENGINE</span>
              </div>
              <h1 className="text-xl font-black tracking-tight text-slate-100">
                CIRCULAR SHOOTER 1V1 <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-indigo-400">円軌道シューター</span>
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-400 bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span className="text-slate-300">Ready to Play</span>
            </div>
          </div>

        </div>
      </header>

      {/* MAIN GAME ENGINE WORKSPACE */}
      <main className="flex-1 py-6 flex items-center justify-center relative">
        <GameCanvas 
          initialGameMode="ai"
          initialTrajectory="parabolic"
          initialMapId="pillar_arena"
        />
      </main>

      {/* EXPLANATORY FEATURE CARDS ROW */}
      <section className="bg-slate-950 border-t border-slate-900/80 py-10 px-6 mt-auto">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="bg-slate-900/40 border border-slate-800/40 p-5 rounded-2xl flex gap-4">
              <div className="text-purple-400 mt-1">
                <Compass size={22} />
              </div>
              <div>
                <h4 className="font-bold text-slate-200 text-sm">標準放物線シューティング (Standard Trajectory)</h4>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  弾は真っ直ぐではなく、自然な重力エネルギーに従って美しい放物線（標準軌道）を描きながら落下します。放物線の曲がり方を計算し、ピラーや壁の上を越えて敵の頭上を狙う射撃戦略が楽しめます。
                </p>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800/40 p-5 rounded-2xl flex gap-4">
              <div className="text-sky-400 mt-1">
                <GitMerge size={22} />
              </div>
              <div>
                <h4 className="font-bold text-slate-200 text-sm">高度なアスレチック操作 (Advanced Platforming)</h4>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  各キャラクターは移動のほかに<strong>「二段ジャンプ」</strong>、壁を滑走して蹴る<strong>「壁ジャンプ（壁キック）」</strong>を繰り出せます。垂直の谷や中央ピラーを軽快に飛び回りながら空中ビームを放ちましょう！
                </p>
              </div>
            </div>

            <div className="bg-slate-900/40 border border-slate-800/40 p-5 rounded-2xl flex gap-4">
              <div className="text-cyan-400 mt-1">
                <Target size={22} className="animate-pulse" />
              </div>
              <div>
                <h4 className="font-bold text-slate-200 text-sm">精密照準システム (Precision Reticle Aim)</h4>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  画面上を指し示す直感的な照準（クロスヘア）が表示されます。着弾地点そのものに真っ直ぐ向かうのではなく、発射後は重力物理に従って軌道が落下するため、風変わりな物理射撃テクニックが攻略の鍵です。
                </p>
              </div>
            </div>

          </div>

          <div className="text-center text-[11px] text-slate-500 font-mono mt-8 pt-4 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span>© 2026 2D Retrowave Physics Simulator. Offline-friendly Sandbox.</span>
            <span>Made with React 19, Tailwind v4 & Canvas 2D API ✧</span>
          </div>
        </div>
      </section>
    </div>
  );
}
