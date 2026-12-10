package com.mydiary.app;

import android.content.Context;
import android.util.AttributeSet;
import android.view.ActionMode;
import android.view.Menu;
import android.view.MenuItem;
import android.view.View;
import android.webkit.WebView;

/** The app's WebView without the system's floating text-selection menu (Cut, Copy, Paste, Translate…):
    the editor's toolbar has those buttons instead. The menu is emptied rather than refused, so selecting
    text and its handles keep working. */
public final class EditorWebView extends WebView {
    public EditorWebView(Context context) {
        super(context);
    }

    public EditorWebView(Context context, AttributeSet attrs) {
        super(context, attrs);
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
