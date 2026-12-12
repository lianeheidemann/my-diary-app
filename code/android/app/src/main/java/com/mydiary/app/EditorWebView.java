package com.mydiary.app;

import android.content.Context;
import android.net.Uri;
import android.os.Bundle;
import android.util.AttributeSet;
import android.view.ActionMode;
import android.view.Menu;
import android.view.MenuItem;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.view.inputmethod.InputConnectionWrapper;
import android.view.inputmethod.InputContentInfo;
import android.webkit.WebView;

import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;

/** The app's WebView without the system's floating text-selection menu (Cut, Copy, Paste, Translate…):
    the editor's toolbar has those buttons instead. The menu is emptied rather than refused, so selecting
    text and its handles keep working.
    It also tells the keyboard that images are welcome, so tapping an image in the keyboard's clipboard (or its
    image picker) sends it here (commitContent); the image goes to the ImageListener. */
public final class EditorWebView extends WebView {
    private static final String[] IMAGE_TYPES = {"image/png", "image/jpeg", "image/gif", "image/webp"};

    /** Receives an image from the keyboard; calls `done` once the image has been read. */
    interface ImageListener {
        void onImage(Uri uri, Runnable done);
    }

    private ImageListener imageListener;

    public EditorWebView(Context context) {
        super(context);
    }

    public EditorWebView(Context context, AttributeSet attrs) {
        super(context, attrs);
    }

    void onImage(ImageListener listener) {
        imageListener = listener;
    }

    @Override
    public InputConnection onCreateInputConnection(EditorInfo outAttrs) {
        InputConnection ic = super.onCreateInputConnection(outAttrs);
        if (ic == null || imageListener == null) return ic;
        Set<String> types = new LinkedHashSet<>();
        if (outAttrs.contentMimeTypes != null) Collections.addAll(types, outAttrs.contentMimeTypes);
        Collections.addAll(types, IMAGE_TYPES);
        outAttrs.contentMimeTypes = types.toArray(new String[0]);
        return new ImageInput(ic, imageListener);
    }

    /** Passes everything to the WebView's connection, except images from the keyboard. */
    private static final class ImageInput extends InputConnectionWrapper {
        private final ImageListener listener;

        ImageInput(InputConnection target, ImageListener listener) {
            super(target, true);
            this.listener = listener;
        }

        @Override
        public boolean commitContent(InputContentInfo info, int flags, Bundle opts) {
            if (!info.getDescription().hasMimeType("image/*")) return super.commitContent(info, flags, opts);
            if ((flags & INPUT_CONTENT_GRANT_READ_URI_PERMISSION) != 0) {
                try {
                    info.requestPermission();
                } catch (Exception e) {
                    return false;
                }
            }
            listener.onImage(info.getContentUri(), info::releasePermission);
            return true;
        }
    }

    @Override
    public ActionMode startActionMode(ActionMode.Callback callback) {
        return super.startActionMode(new EmptyMenu(callback));
    }

    @Override
    public ActionMode startActionMode(ActionMode.Callback callback, int type) {
        return super.startActionMode(new EmptyMenu(callback), type);
    }

    /** Passes everything to the WebView's own callback, then removes every menu item. */
    private static final class EmptyMenu extends ActionMode.Callback2 {
        private final ActionMode.Callback inner;

        EmptyMenu(ActionMode.Callback inner) {
            this.inner = inner;
        }

        @Override
        public boolean onCreateActionMode(ActionMode mode, Menu menu) {
            boolean ok = inner.onCreateActionMode(mode, menu);
            menu.clear();
            return ok;
        }

        @Override
        public boolean onPrepareActionMode(ActionMode mode, Menu menu) {
            inner.onPrepareActionMode(mode, menu);
            menu.clear();
            return true;
        }

        @Override
        public boolean onActionItemClicked(ActionMode mode, MenuItem item) {
            return inner.onActionItemClicked(mode, item);
        }

        @Override
        public void onDestroyActionMode(ActionMode mode) {
            inner.onDestroyActionMode(mode);
        }

        @Override
        public void onGetContentRect(ActionMode mode, View view, android.graphics.Rect outRect) {
            if (inner instanceof ActionMode.Callback2) ((ActionMode.Callback2) inner).onGetContentRect(mode, view, outRect);
            else super.onGetContentRect(mode, view, outRect);
        }
    }
}
