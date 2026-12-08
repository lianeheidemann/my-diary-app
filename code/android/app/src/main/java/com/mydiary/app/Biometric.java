package com.mydiary.app;

import android.app.Activity;
import android.content.pm.PackageManager;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;

/** Fingerprint/face unlock for the PIN lock. Replies via window.onAndroidBiometric('ok' | 'cancel' | 'error'). */
final class Biometric {
    private final Activity activity;
    private final PageEvents events;

    Biometric(Activity activity, PageEvents events) {
        this.activity = activity;
        this.events = events;
    }

    /** True when the phone can unlock with a fingerprint or face (Android 9+, something enrolled). */
    @SuppressWarnings("deprecation")
    boolean available() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            BiometricManager bm = activity.getSystemService(BiometricManager.class);
            return bm != null && bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            BiometricManager bm = activity.getSystemService(BiometricManager.class);
            return bm != null && bm.canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
        }
        return activity.getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT);
    }

    /** Shows the system fingerprint/face prompt (UI thread). */
    void show(String title, String subtitle, String cancelLabel) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P || !available()) {
            reply("error");
            return;
        }
        BiometricPrompt.Builder builder = new BiometricPrompt.Builder(activity).setTitle(title).setSubtitle(subtitle);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            builder.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK);
        }
        builder.setNegativeButton(cancelLabel, activity.getMainExecutor(), (dialog, which) -> reply("cancel"));
        builder.build().authenticate(new CancellationSignal(), activity.getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
            @Override
            public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                reply("ok");
            }

            @Override
            public void onAuthenticationError(int code, CharSequence message) {
                boolean cancelled = code == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED
                        || code == BiometricPrompt.BIOMETRIC_ERROR_CANCELED;
                reply(cancelled ? "cancel" : "error");
            }
        });
    }

    private void reply(String result) {
        events.send("onAndroidBiometric", result);
    }
}
