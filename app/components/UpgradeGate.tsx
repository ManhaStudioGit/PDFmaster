"use client";

import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { useUsage } from "./UsageProvider";
import { Lock, Sparkles, X } from "lucide-react";

export default function UpgradeGate() {
  const { gateOpen, closeGate, used, limit, isSignedIn } = useUsage();
  if (!gateOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm" onClick={closeGate}>
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-8 text-center space-y-5" onClick={(e) => e.stopPropagation()}>
        <button onClick={closeGate} className="absolute top-3 right-3 text-slate-400 hover:text-slate-700">
          <X className="w-5 h-5" />
        </button>

        <div className="mx-auto w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center">
          <Lock className="w-8 h-8 text-indigo-600" />
        </div>

        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">{isSignedIn ? "Limit Reached" : "Free limit reached"}</h2>
          <p className="text-sm text-slate-500">
            {isSignedIn ? (
              <>You&apos;ve processed {used} of {limit} files. Contact us for a higher plan.</>
            ) : (
              <>You&apos;ve used all {limit} free files. Sign in to get <strong>25 more</strong> (50 total).</>
            )}
          </p>
        </div>

        {!isSignedIn && (
          <div className="flex flex-col space-y-3 pt-2">
            <SignUpButton mode="modal">
              <button className="flex items-center justify-center space-x-2 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition-colors">
                <Sparkles className="w-5 h-5" />
                <span>Create free account · +25 files</span>
              </button>
            </SignUpButton>
            <SignInButton mode="modal">
              <button className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3 rounded-lg transition-colors">
                I already have an account
              </button>
            </SignInButton>
          </div>
        )}
      </div>
    </div>
  );
}
