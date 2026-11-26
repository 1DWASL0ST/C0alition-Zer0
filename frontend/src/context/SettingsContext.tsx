import React, { createContext, useState, useContext, useRef, useEffect} from 'react';
import { AppState, AppStateStatus} from 'react-native'
import Sound from 'react-native-sound';

Sound.setCategory('Playback');

interface SettingsContextType {
  volume: number;
  setVolume: (vol: number) => void;
  language: 'ru' | 'en';
  setLanguage: (lang: 'ru' | 'en') => void;
  menuMusic: React.MutableRefObject<Sound | null>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const [volume, setVolumeState] = useState(0.5);
  const [language, setLanguage] = useState<'ru' | 'en'>('ru');
  const menuMusic = useRef<Sound | null>(null);

  // 1. Создаем музыку при запуске приложения
  useEffect(() => {
    const music = new Sound('menu', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('Ошибка загрузки музыки:', error);
        return;
      }
      music.setNumberOfLoops(-1); // Зацикливаем
      music.play();               // Сначала play
      music.setVolume(volume);    // Потом setVolume (важно для Android!)
      menuMusic.current = music;
      console.log('Музыка запущена, громкость', volume);
    });

    return () => {
      music.stop();
      music.release();
    };
  }, []);

  // 2. Меняем громкость, когда пользователь двигает ползунок
  useEffect(() => {
    if (menuMusic.current) {
      console.log('Применяю громкость', volume);
      if (!menuMusic.current.isPlaying()) {
        menuMusic.current.play();
      }
      menuMusic.current.setVolume(volume);
    }
  }, [volume]);

  const setVolume = (val: number) => {
    setVolumeState(val);
  };

useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (!menuMusic.current) return;

      if (nextAppState === 'background' || nextAppState === 'inactive') {
        // Приложение свернули или заблокировали экран — ставим на паузу
        menuMusic.current.pause();
      } else if (nextAppState === 'active') {
        // Приложение вернулось на экран — включаем обратно
        menuMusic.current.play();
      }
    });

    // Отписываемся при размонтировании
    return () => {
      subscription.remove();
    };
  }, []);

  return (
    <SettingsContext.Provider value={{ volume, setVolume, language, setLanguage, menuMusic }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within SettingsProvider');
  return context;
};