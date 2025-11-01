import React from 'react';
import { Link } from 'react-router-dom';

// IMPORTANT: Replace this placeholder link with the actual invite link to your Telegram channel or bot.
const TELEGRAM_INVITE_LINK = 'https://t.me/deals_alert_90_percent_bot';

export default function JoinBotPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
      <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-lg text-center border-t-8 border-orange-500">
        
        <h1 className="text-3xl font-extrabold text-gray-900 mb-4">
          🚨 Get RealTime Deals Instantly! 🚀
        </h1>
        
        <p className="text-gray-600 mb-6">
          Never miss a hot deal! Join our dedicated Telegram notification service to receive instant alerts (price drops over 45%).
        </p>
        
        <div className="space-y-4">
          <a
            href={TELEGRAM_INVITE_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-block px-8 py-3 bg-blue-500 text-white font-bold rounded-lg shadow-md hover:bg-blue-600 transition-colors transform hover:scale-[1.02]"
            aria-label="Join Telegram Bot"
          >
            Click Here to Join the Telegram Bot
          </a>
          
          <div className="text-left p-3 bg-gray-100 rounded-lg border border-gray-200">
            <h2 className="font-semibold text-gray-800 mb-1">How to join:</h2>
            <ol className="list-decimal list-inside text-sm text-gray-700 space-y-1">
              <li>Click the **"Join the Telegram Bot"** button above.</li>
              <li>You will be redirected to Telegram. Click **"Start"** or **"Join"** to subscribe to deals.</li>
              <li>That's it! You will receive instant notifications when new deals are posted.</li>
            </ol>
          </div>
        </div>
        
        <div className="mt-8">
          <Link to="/" className="text-sm text-gray-500 hover:text-orange-600 transition-colors">
            ← Back to Deals Feed
          </Link>
        </div>
      </div>
    </div>
  );
}