import React, { useState, useEffect } from 'react';
import { Moon, Sun, Users, Stethoscope, Skull, Play, Volume2, RotateCcw, ChevronRight, Check, Settings, Pause, Eye, SkipForward } from 'lucide-react';

const MafiaGameModerator = () => {
  const [page, setPage] = useState('home');
  const [round, setRound] = useState(0);
  const [volume, setVolume] = useState(80);
  const [autoPlaySpeed, setAutoPlaySpeed] = useState(4);
  
  const availableNames = ['فارس', 'حمود', 'ياسر', 'جمول', 'خالد', 'فيصل', 'عبدالله'];
  const [selectedPlayers, setSelectedPlayers] = useState([]);
  const [alivePlayers, setAlivePlayers] = useState([]);
  const [deadPlayers, setDeadPlayers] = useState([]);
  
  const [mafiaTarget, setMafiaTarget] = useState('');
  const [doctorSave, setDoctorSave] = useState('');
  const [shaybReady, setShaybReady] = useState(false);
  const [lastRoundMafia, setLastRoundMafia] = useState('');
  const [lastRoundDoctor, setLastRoundDoctor] = useState('');
  
  const [currentMessage, setCurrentMessage] = useState('');
  const [isNightPhase, setIsNightPhase] = useState(true);
  const [waitingFor, setWaitingFor] = useState(''); // 'shayb', 'mafia', 'doctor', 'vote', 'skip', or ''

  const speak = (text) => {
    return new Promise((resolve) => {
      setCurrentMessage(text);
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.volume = volume / 100;
      utterance.onend = resolve;
      window.speechSynthesis.speak(utterance);
    });
  };

  const wait = (seconds) => {
    return new Promise(resolve => setTimeout(resolve, seconds * 1000));
  };

  const togglePlayer = (name) => {
    if (selectedPlayers.includes(name)) {
      setSelectedPlayers(selectedPlayers.filter(p => p !== name));
    } else {
      setSelectedPlayers([...selectedPlayers, name]);
    }
  };

  const startGame = async () => {
    if (selectedPlayers.length < 4) {
      alert('يجب اختيار 4 لاعبين على الأقل');
      return;
    }
    setAlivePlayers([...selectedPlayers]);
    setDeadPlayers([]);
    setRound(1);
    setPage('game');
    setIsNightPhase(true);
    runNightPhase();
  };

  const runNightPhase = async () => {
    setIsNightPhase(true);
    
    // Show summary from last round (skip first round)
    if (round > 1 && lastRoundDoctor && lastRoundMafia) {
      await speak(`Round ${round - 1} summary.`);
      await wait(1);
      await speak(`The Doctor protected someone.`);
      await wait(1);
      await speak(`The Mafia wanted to kill someone.`);
      await wait(2);
    }
    
    await speak('Everyone close your eyes and sleep.');
    await wait(autoPlaySpeed);
    
    // Shayb turn (first)
    await speak('Seer, open your eyes.');
    await wait(autoPlaySpeed);
    await speak('Press start when ready.');
    setWaitingFor('shayb');
  };

  const continueAfterShayb = async () => {
    setShaybReady(false);
    setWaitingFor('');
    await speak('Seer, close your eyes.');
    await wait(autoPlaySpeed);
    
    // Mafia turn
    await speak('Mafia, open your eyes.');
    await wait(autoPlaySpeed);
    await speak('Recognize each other and choose your victim.');
    setWaitingFor('mafia');
  };

  const continueAfterMafia = async () => {
    if (!mafiaTarget) {
      alert('Please select a target for Mafia');
      return;
    }
    setWaitingFor('');
    await speak('Mafia, close your eyes.');
    await wait(autoPlaySpeed);
    
    // Doctor turn
    await speak('Doctor, open your eyes.');
    await wait(autoPlaySpeed);
    await speak('Choose someone to protect tonight.');
    setWaitingFor('doctor');
  };

  const continueAfterDoctor = async () => {
    if (!doctorSave) {
      alert('Please select who the doctor protects');
      return;
    }
    setWaitingFor('');
    await speak('Doctor, close your eyes.');
    await wait(autoPlaySpeed);
    
    // Start day phase
    runDayPhase();
  };

  const runDayPhase = async () => {
    setIsNightPhase(false);
    
    await speak('Everyone, open your eyes! A new day has begun.');
    await wait(autoPlaySpeed);
    
    // Announce what happened (without revealing names)
    if (mafiaTarget === doctorSave) {
      await speak('The Mafia tried to kill someone, but the Doctor saved them!');
      await wait(1);
      await speak('A player was protected by the Doctor.');
    } else {
      await speak('The Mafia attacked the city last night!');
      await wait(1);
      await speak('A player has been killed by the Mafia.');
      // Kill the player
      setAlivePlayers(prev => prev.filter(p => p !== mafiaTarget));
      setDeadPlayers(prev => [...prev, mafiaTarget]);
    }
    
    await wait(autoPlaySpeed);
    await speak('The accusation phase begins now. Voting time!');
    
    setWaitingFor('vote');
  };

  const continueAfterVote = async (eliminatedPlayer) => {
    setWaitingFor('');
    
    // Remove eliminated player
    setAlivePlayers(prev => prev.filter(p => p !== eliminatedPlayer));
    setDeadPlayers(prev => [...prev, eliminatedPlayer]);
    
    await wait(2);
    
    // Save last round data
    setLastRoundMafia(mafiaTarget);
    setLastRoundDoctor(doctorSave);
    
    // Reset for next round
    setMafiaTarget('');
    setDoctorSave('');
    
    // Show skip option before next round
    setWaitingFor('skip');
  };

  const skipToNextRound = async () => {
    setWaitingFor('');
    setRound(prev => prev + 1);
    
    // Start new night
    runNightPhase();
  };

  const resetGame = () => {
    window.speechSynthesis.cancel();
    setPage('home');
    setRound(0);
    setSelectedPlayers([]);
    setAlivePlayers([]);
    setDeadPlayers([]);
    setMafiaTarget('');
    setDoctorSave('');
    setShaybReady(false);
    setLastRoundMafia('');
    setLastRoundDoctor('');
    setWaitingFor('');
    setCurrentMessage('');
  };

  const endGameMafia = async () => {
    setWaitingFor('');
    await speak('Game Over! Mafia wins! Their number now equals the citizens.');
  };

  const endGameCitizens = async () => {
    setWaitingFor('');
    await speak('Game Over! Citizens win! All Mafia members have been eliminated!');
  };

  // Home Page
  if (page === 'home') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black text-white flex items-center justify-center p-4" dir="rtl">
        <div className="max-w-2xl w-full">
          <div className="text-center mb-12">
            <div className="text-8xl mb-6">🎭</div>
            <h1 className="text-6xl font-bold mb-4 bg-gradient-to-r from-red-500 via-purple-500 to-blue-500 bg-clip-text text-transparent">
              لعبة مافيا
            </h1>
            <p className="text-xl text-gray-300 mb-2">الذكاء الصنعاني الاول من نوعه</p>
            <p className="text-gray-400">ابد العب وازهلني انا البوت</p>
          </div>

          <div className="bg-gray-800/50 backdrop-blur rounded-2xl p-8 border border-gray-700 mb-6">
            <h2 className="text-2xl font-bold mb-6 text-purple-400">مميزاتي</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="text-2xl">🤖</div>
                <div>
                  <h3 className="font-bold text-lg">فولي ديجتال يولد</h3>
                  <p className="text-gray-400 text-sm">تنكلوجيا وشامبووو</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="text-2xl">🎯</div>
                <div>
                  <h3 className="font-bold text-lg">لابوبو زوط انت وياه</h3>
                  <p className="text-gray-400 text-sm">قاهر عشاق فيفا البيسك</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="text-2xl">♈️</div>
                <div>
                  <h3 className="font-bold text-lg">حاصل على تصنيف خشم عبدالمجيد عبدالله</h3>
                  <p className="text-gray-400 text-sm">الاول على الدفعه</p>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => setPage('setup')}
            className="w-full py-6 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 rounded-2xl font-bold text-2xl transition flex items-center justify-center gap-3 shadow-lg shadow-purple-500/50"
          >
            <Play size={32} />
            لا تضغطني
            <ChevronRight size={32} />
          </button>
        </div>
      </div>
    );
  }

  // Setup Page
  if (page === 'setup') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black text-white p-4" dir="rtl">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setPage('home')}
            className="mb-6 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition"
          >
            ← العودة
          </button>

          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-red-500 via-purple-500 to-blue-500 bg-clip-text text-transparent">
              إعداد اللعبة
            </h1>
            <p className="text-gray-300">اختر اللاعبين</p>
          </div>

          {/* Settings */}
          <div className="bg-gray-800/50 backdrop-blur rounded-xl p-6 border border-gray-700 mb-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Settings className="text-purple-400" size={24} />
              الإعدادات
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-400 mb-2 block">مستوى الصوت: {volume}%</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>
              <div>
                <label className="text-sm text-gray-400 mb-2 block">
                  وقت الانتظار: {autoPlaySpeed} ثانية
                </label>
                <input
                  type="range"
                  min="1"
                  max="8"
                  value={autoPlaySpeed}
                  onChange={(e) => setAutoPlaySpeed(Number(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
              </div>
            </div>
          </div>

          {/* Player Selection */}
          <div className="bg-gray-800/50 backdrop-blur rounded-xl p-6 border border-gray-700 mb-6">
            <h2 className="text-xl font-bold mb-4 text-purple-400">
              اختر اللاعبين (الحد الأدنى 4)
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {availableNames.map((name) => (
                <button
                  key={name}
                  onClick={() => togglePlayer(name)}
                  className={`p-4 rounded-xl font-bold transition-all transform hover:scale-105 ${
                    selectedPlayers.includes(name)
                      ? 'bg-gradient-to-r from-green-600 to-emerald-600 shadow-lg shadow-green-500/50'
                      : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  {selectedPlayers.includes(name) && (
                    <Check className="inline ml-2" size={20} />
                  )}
                  {name}
                </button>
              ))}
            </div>
            
            <div className="bg-gray-700/50 p-4 rounded-lg">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-400">اللاعبون المختارون:</span>
                <span className="text-cyan-400 font-bold">{selectedPlayers.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">عدد المافيا:</span>
                <span className="text-red-400 font-bold">
                  {Math.floor(selectedPlayers.length / 3)}
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={startGame}
            disabled={selectedPlayers.length < 4}
            className={`w-full py-6 rounded-xl font-bold text-xl transition flex items-center justify-center gap-3 ${
              selectedPlayers.length >= 4
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 shadow-lg shadow-purple-500/50'
                : 'bg-gray-700 cursor-not-allowed opacity-50'
            }`}
          >
            <Play size={28} />
            بدء اللعبة
          </button>
        </div>
      </div>
    );
  }

  // Game Page
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black text-white p-4" dir="rtl">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={resetGame}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition flex items-center gap-2"
          >
            <RotateCcw size={18} />
            إنهاء اللعبة
          </button>
          <div className="text-center">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-red-500 via-purple-500 to-blue-500 bg-clip-text text-transparent">
              الجولة {round}
            </h1>
            <p className="text-gray-400 text-sm">
              {isNightPhase ? '🌙 مرحلة الليل' : '☀️ مرحلة النهار'}
            </p>
          </div>
          <div className="w-24"></div>
        </div>

        {/* Current Message */}
        {currentMessage && (
          <div className="bg-purple-900/30 backdrop-blur rounded-xl p-4 mb-6 border border-purple-500 text-center">
            <p className="text-lg text-purple-200">{currentMessage}</p>
          </div>
        )}

        {/* Players Status */}
        <div className="grid md:grid-cols-2 gap-4 mb-6">
          <div className="bg-gray-800/50 backdrop-blur rounded-xl p-4 border border-green-700">
            <h3 className="text-lg font-bold text-green-400 mb-3 flex items-center gap-2">
              <Users size={20} />
              أحياء ({alivePlayers.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {alivePlayers.map((player) => (
                <span
                  key={player}
                  className="px-3 py-2 bg-green-700/30 rounded-lg text-sm font-bold"
                >
                  {player}
                </span>
              ))}
            </div>
          </div>
          <div className="bg-gray-800/50 backdrop-blur rounded-xl p-4 border border-red-700">
            <h3 className="text-lg font-bold text-red-400 mb-3 flex items-center gap-2">
              <Skull size={20} />
              اللي في المدرج يتفرج ({deadPlayers.length})
            </h3>
            <div className="flex flex-wrap gap-2">
              {deadPlayers.map((player) => (
                <span
                  key={player}
                  className="px-3 py-2 bg-red-700/30 rounded-lg text-sm font-bold line-through opacity-60"
                >
                  {player}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Shayb Turn */}
        {waitingFor === 'shayb' && (
          <div className="bg-yellow-900/20 p-6 rounded-xl border border-yellow-700 mb-4">
            <h3 className="text-yellow-400 font-bold mb-3 flex items-center gap-2 text-xl">
              <Eye size={24} />
              الشايب
            </h3>
            <p className="text-gray-300 mb-4">الشايب ينظر حوله ويختار ورقه. اضغط ابدأ عندما تكون جاهزاً.</p>
            <button
              onClick={continueAfterShayb}
              className="w-full py-3 bg-yellow-600 hover:bg-yellow-700 rounded-lg font-bold text-lg"
            >
              ابدأ
            </button>
          </div>
        )}

        {/* Input Required - Mafia */}
        {waitingFor === 'mafia' && (
          <div className="bg-red-900/20 p-6 rounded-xl border border-red-700 mb-4">
            <h3 className="text-red-400 font-bold mb-3 flex items-center gap-2 text-xl">
              <Skull size={24} />
              اختر هدف المافيا
            </h3>
            <select
              value={mafiaTarget}
              onChange={(e) => setMafiaTarget(e.target.value)}
              className="w-full bg-gray-700 text-white p-3 rounded-lg text-lg mb-3"
            >
              <option value="">اختر اللاعب...</option>
              {alivePlayers.map((player) => (
                <option key={player} value={player}>{player}</option>
              ))}
            </select>
            <button
              onClick={continueAfterMafia}
              disabled={!mafiaTarget}
              className={`w-full py-3 rounded-lg font-bold text-lg ${
                mafiaTarget
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-gray-700 cursor-not-allowed opacity-50'
              }`}
            >
              تأكيد ومتابعة
            </button>
          </div>
        )}

        {/* Input Required - Doctor */}
        {waitingFor === 'doctor' && (
          <div className="bg-green-900/20 p-6 rounded-xl border border-green-700 mb-4">
            <h3 className="text-green-400 font-bold mb-3 flex items-center gap-2 text-xl">
              <Stethoscope size={24} />
              اختر من يحمي الدكتور
            </h3>
            <select
              value={doctorSave}
              onChange={(e) => setDoctorSave(e.target.value)}
              className="w-full bg-gray-700 text-white p-3 rounded-lg text-lg mb-3"
            >
              <option value="">اختر اللاعب...</option>
              {alivePlayers.map((player) => (
                <option key={player} value={player}>{player}</option>
              ))}
            </select>
            <button
              onClick={continueAfterDoctor}
              disabled={!doctorSave}
              className={`w-full py-3 rounded-lg font-bold text-lg ${
                doctorSave
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-gray-700 cursor-not-allowed opacity-50'
              }`}
            >
              تأكيد ومتابعة
            </button>
          </div>
        )}

        {/* Input Required - Vote */}
        {waitingFor === 'vote' && (
          <div className="bg-purple-900/20 p-6 rounded-xl border border-purple-700 mb-4">
            <h3 className="text-purple-400 font-bold mb-3 flex items-center gap-2 text-xl">
              <Users size={24} />
              اختر اللاعب المُقصى
            </h3>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {alivePlayers.map((player) => (
                <button
                  key={player}
                  onClick={() => continueAfterVote(player)}
                  className="p-4 bg-purple-600 hover:bg-purple-700 rounded-lg font-bold text-lg"
                >
                  {player}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setWaitingFor('');
                setLastRoundMafia(mafiaTarget);
                setLastRoundDoctor(doctorSave);
                setMafiaTarget('');
                setDoctorSave('');
                setWaitingFor('skip');
              }}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-bold text-lg flex items-center justify-center gap-2"
            >
              <SkipForward size={20} />
              تخطي - لا يتم إقصاء أحد
            </button>
          </div>
        )}

        {/* Skip to Next Round */}
        {waitingFor === 'skip' && (
          <div className="bg-blue-900/20 p-6 rounded-xl border border-blue-700 mb-4">
            <h3 className="text-blue-400 font-bold mb-3 flex items-center gap-2 text-xl">
              <SkipForward size={24} />
              جولة
            </h3>
            <p className="text-gray-300 mb-4">اضغط للانتقال إلى الجولة التالية</p>
            <button
              onClick={skipToNextRound}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-bold text-lg"
            >
              تخطي إلى الجولة التالية
            </button>
          </div>
        )}

        {/* Manual End Game Controls */}
        <div className="grid md:grid-cols-2 gap-4">
          <button
            onClick={endGameMafia}
            className="p-4 bg-red-600 hover:bg-red-700 rounded-lg font-bold flex items-center justify-center gap-2"
          >
            <Skull size={20} />
            إعلان فوز المافيا
          </button>
          <button
            onClick={endGameCitizens}
            className="p-4 bg-yellow-600 hover:bg-yellow-700 rounded-lg font-bold flex items-center justify-center gap-2"
          >
            <Sun size={20} />
            إعلان فوز المواطنين
          </button>
        </div>
      </div>
    </div>
  );
};

export default MafiaGameModerator;