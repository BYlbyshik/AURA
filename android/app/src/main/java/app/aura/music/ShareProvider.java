package app.aura.music;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;
public final class ShareProvider extends ContentProvider {
    @Override public boolean onCreate(){return true;}
    private File file(Uri uri) throws FileNotFoundException{try{File root=new File(getContext().getCacheDir(),"exports").getCanonicalFile(),f=new File(root,uri.getLastPathSegment()==null?"":uri.getLastPathSegment()).getCanonicalFile();if(!f.getPath().startsWith(root.getPath()+File.separator)||!f.isFile())throw new FileNotFoundException();return f;}catch(IOException e){throw new FileNotFoundException("Файл недоступен");}}
    @Override public ParcelFileDescriptor openFile(Uri uri,String mode) throws FileNotFoundException{if(!"r".equals(mode))throw new FileNotFoundException("Доступ только для чтения");return ParcelFileDescriptor.open(file(uri),ParcelFileDescriptor.MODE_READ_ONLY);}
    @Override public Cursor query(Uri uri,String[] projection,String selection,String[] args,String sort){String[] columns=projection==null?new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE}:projection;MatrixCursor out=new MatrixCursor(columns);try{File f=file(uri);Object[] row=new Object[columns.length];for(int i=0;i<columns.length;i++)row[i]=OpenableColumns.DISPLAY_NAME.equals(columns[i])?f.getName():OpenableColumns.SIZE.equals(columns[i])?f.length():null;out.addRow(row);}catch(Exception ignored){}return out;}
    @Override public String getType(Uri uri){String ext=Library.ext(uri.getLastPathSegment()==null?"":uri.getLastPathSegment());if(ext.equals("apk"))return "application/vnd.android.package-archive";if(ext.equals("aurapack"))return "application/x-aurapack";switch(ext){case "mp3":return "audio/mpeg";case "flac":return "audio/flac";case "wav":return "audio/wav";case "m4a":return "audio/mp4";case "ogg":case "opus":return "audio/ogg";default:return "audio/*";}}
    @Override public Uri insert(Uri uri,ContentValues values){throw new UnsupportedOperationException();}
    @Override public int update(Uri uri,ContentValues values,String selection,String[] args){throw new UnsupportedOperationException();}
    @Override public int delete(Uri uri,String selection,String[] args){throw new UnsupportedOperationException();}
}
