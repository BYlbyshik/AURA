package app.aura.music;
import android.app.Application;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;
import java.io.File;
import java.lang.ref.WeakReference;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
public final class AuraApp extends Application {
    public static AuraApp instance;
    public Library library;
    public UpdateManager updates;
    public volatile boolean visualActive=false,uiVisible=false;
    public Exception loadError;
    public final ExecutorService control=Executors.newSingleThreadExecutor();
    public final ExecutorService worker=Executors.newSingleThreadExecutor();
    public final Handler main=new Handler(Looper.getMainLooper());
    public WeakReference<MainActivity> activity=new WeakReference<>(null);
    @Override public void onCreate(){super.onCreate();instance=this;try{library=new Library(new File(getFilesDir(),"library"));library.setFingerprintReader(AudioFingerprint::read);updates=new UpdateManager(this);File dir=new File(getCacheDir(),"previews");if(dir.exists()){File[] files=dir.listFiles();if(files!=null)for(File f:files)f.delete();}}catch(Exception e){loadError=e;}}
    public void emit(String type,Object data){main.post(()->{MainActivity a=activity.get();if(a!=null)a.emit(type,data);});}
    public void error(Exception e){emit("error",e.getMessage()==null?e.toString():e.getMessage());}
}
