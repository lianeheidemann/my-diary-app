package com.meudiario.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;

/**
 * Provider mínimo que entrega ao app de câmera um arquivo temporário para gravar a foto
 * (substitui o FileProvider do AndroidX, que este projeto não usa).
 * Só serve arquivos da pasta cache/camera/ do próprio app; não é exportado (acesso só por permissão concedida).
 */
public class CameraPhotoProvider extends ContentProvider {
    private static final String DIR = "camera";

    static String authority(Context c) { return c.getPackageName() + ".camera"; }

    static File newPhotoFile(Context c) throws IOException {
        File dir = new File(c.getCacheDir(), DIR);
        if (!dir.exists() && !dir.mkdirs()) throw new IOException("sem pasta de cache");
        File[] old = dir.listFiles();          // apaga fotos temporárias antigas
        if (old != null) for (File f : old) //noinspection ResultOfMethodCallIgnored
            f.delete();
        return new File(dir, "photo-" + System.currentTimeMillis() + ".jpg");
    }

    static Uri uriFor(Context c, File f) {
        return new Uri.Builder().scheme("content").authority(authority(c)).appendPath(f.getName()).build();
    }

    private File fileFor(Uri uri) throws FileNotFoundException {
        String name = uri.getLastPathSegment();
        if (name == null || name.contains("/") || name.contains("..")) throw new FileNotFoundException(String.valueOf(uri));
        Context c = getContext();
        if (c == null) throw new FileNotFoundException("sem contexto");
        return new File(new File(c.getCacheDir(), DIR), name);
    }

    @Override public boolean onCreate() { return true; }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(fileFor(uri), ParcelFileDescriptor.parseMode(mode));
    }

    @Override
    public String getType(Uri uri) { return "image/jpeg"; }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] args, String sort) {
        File f;
        try { f = fileFor(uri); } catch (FileNotFoundException e) { return null; }
        MatrixCursor cursor = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        cursor.addRow(new Object[]{f.getName(), f.length()});
        return cursor;
    }

    @Override public Uri insert(Uri uri, ContentValues values) { return null; }
    @Override public int delete(Uri uri, String selection, String[] args) { return 0; }
    @Override public int update(Uri uri, ContentValues values, String selection, String[] args) { return 0; }
}
