package com.mydiary.app;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.provider.MediaStore;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;

import java.io.File;

/** What the page asks the system for: the file picker and the camera for <input type="file"> (backup and photos),
    and the microphone for voice recordings (getUserMedia). */
final class PageChromeClient extends WebChromeClient {
    static final int REQ_CHOOSE_FILE = 2;
    static final int REQ_CAMERA = 3;
    static final int REQ_AUDIO = 6;

    private final Activity activity;
    /** File/photo the page asked for (<input type="file">); it must get an answer, even an empty one. */
    private ValueCallback<Uri[]> fileCallback;
    /** Camera photo in progress (temporary file served by CameraPhotoProvider). */
    private Uri cameraUri;
    /** The page's request for the microphone, waiting for the Android permission. */
    private PermissionRequest audioRequest;

    PageChromeClient(Activity activity) {
        this.activity = activity;
    }

    @Override
    public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
        if (fileCallback != null) fileCallback.onReceiveValue(null);
        fileCallback = callback;
        if (params.isCaptureEnabled() && openCamera()) return true;
        try {
            activity.startActivityForResult(params.createIntent(), REQ_CHOOSE_FILE);
        } catch (Exception e) {
            finishFileChooser(null);
        }
        return true;
    }

    // Microphone for voice recordings: only for the app's own page, after the Android permission.
    @Override
    public void onPermissionRequest(PermissionRequest request) {
        boolean audio = false;
        for (String r : request.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) audio = true;
        if (!audio || !request.getOrigin().toString().startsWith("file:")) { request.deny(); return; }
        if (activity.checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
            request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            return;
        }
        if (audioRequest != null) audioRequest.deny();
        audioRequest = request;
        activity.requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, REQ_AUDIO);
    }

    @Override
    public void onPermissionRequestCanceled(PermissionRequest request) {
        if (request == audioRequest) audioRequest = null;
    }

    /** The answer to the microphone permission. */
    void onAudioPermission(boolean allowed) {
        if (audioRequest == null) return;
        if (allowed) audioRequest.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
        else audioRequest.deny();
        audioRequest = null;
    }

    /** The answer of the file picker. */
    void onFileChosen(boolean ok, int resultCode, Intent data) {
        finishFileChooser(ok ? pickedUris(resultCode, data) : null);
    }

    /** The answer of the camera app. */
    void onPhotoTaken(boolean ok) {
        finishFileChooser(ok && cameraUri != null ? new Uri[]{cameraUri} : null);
        cameraUri = null;
    }

    /** Opens the system camera app, writing the photo to a temporary file. */
    private boolean openCamera() {
        try {
            File photo = CameraPhotoProvider.newPhotoFile(activity);
            cameraUri = CameraPhotoProvider.uriFor(activity, photo);
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            activity.startActivityForResult(intent, REQ_CAMERA);
            return true;
        } catch (Exception e) {
            cameraUri = null;
            return false; // no camera app: falls back to the file picker
        }
    }

    /** Files chosen in the picker. With <input multiple> gallery apps answer with ClipData
        (even for a single photo), which FileChooserParams.parseResult ignores. */
    private static Uri[] pickedUris(int resultCode, Intent data) {
        ClipData clip = data != null ? data.getClipData() : null;
        if (clip != null && clip.getItemCount() > 0) {
            Uri[] uris = new Uri[clip.getItemCount()];
            for (int i = 0; i < uris.length; i++) uris[i] = clip.getItemAt(i).getUri();
            return uris;
        }
        return FileChooserParams.parseResult(resultCode, data);
    }

    private void finishFileChooser(Uri[] result) {
        if (fileCallback != null) fileCallback.onReceiveValue(result);
        fileCallback = null;
    }
}
