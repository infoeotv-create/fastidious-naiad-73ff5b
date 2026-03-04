import { useState, useEffect } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PushNotifications() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const { token } = useAuth();

  useEffect(() => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      navigator.serviceWorker.register('/sw.js')
        .then(swReg => {
          setRegistration(swReg);
          swReg.pushManager.getSubscription()
            .then(sub => {
              if (sub) {
                setIsSubscribed(true);
                setSubscription(sub);
              }
            });
        })
        .catch(error => console.error('Service Worker Error', error));
    }
  }, []);

  const subscribeUser = async () => {
    if (!registration || !token) return;

    try {
      if (!('Notification' in window)) {
        alert('This browser does not support desktop notification');
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        alert('Notification permission was denied. Please allow notifications in your browser settings to receive updates.');
        return;
      }

      const response = await fetch('/api/vapidPublicKey');
      const vapidPublicKey = await response.text();
      const convertedVapidKey = urlBase64ToUint8Array(vapidPublicKey);

      const sub = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: convertedVapidKey
      });

      await fetch('/api/subscribe', {
        method: 'POST',
        body: JSON.stringify(sub),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      setSubscription(sub);
      setIsSubscribed(true);
    } catch (err: any) {
      console.error('Failed to subscribe the user: ', err);
      if (err.message && err.message.includes('permission denied')) {
        alert('Notification permission was denied. Please allow notifications in your browser settings to receive updates.');
      } else {
        alert('Failed to enable notifications. This feature may not be supported in your current browser or environment.');
      }
    }
  };

  const unsubscribeUser = async () => {
    if (!subscription) return;
    try {
      await subscription.unsubscribe();
      // Optionally notify the server to remove the subscription
      setSubscription(null);
      setIsSubscribed(false);
    } catch (error) {
      console.error('Error unsubscribing', error);
    }
  };

  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !token) {
    return null;
  }

  return (
    <button
      onClick={isSubscribed ? unsubscribeUser : subscribeUser}
      className={`flex items-center justify-center w-10 h-10 rounded-full transition-colors ${
        isSubscribed 
          ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' 
          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
      }`}
      title={isSubscribed ? "Disable Notifications" : "Enable Notifications"}
    >
      {isSubscribed ? <Bell size={20} /> : <BellOff size={20} />}
    </button>
  );
}
