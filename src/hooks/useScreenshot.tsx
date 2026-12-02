import { useState } from 'react';
import html2canvas from 'html2canvas';
import type { Base64Image } from '../types';

export const useScreenshot = () => {
  const [image, setImage] = useState<Base64Image | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const capture = async (element: HTMLElement = document.body) => {
    setIsCapturing(true);
    try {
      const canvas = await html2canvas(element, {
        useCORS: true,
        logging: false,
        allowTaint: false,
        backgroundColor: null,
      });
      const base64 = canvas.toDataURL('image/png');
      setImage(base64);
      return base64;
    } catch (err) {
      console.error('Failed to capture screenshot:', err);
    } finally {
      setIsCapturing(false);
    }
  };

  return { capture, image, isCapturing, setImage };
};
