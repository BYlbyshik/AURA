package app.aura.music;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Pattern;
public final class Network {
    private Network(){}
    private static HttpURLConnection open(String value,String token) throws Exception {
        HttpURLConnection c=(HttpURLConnection)new URL(value).openConnection();c.setInstanceFollowRedirects(false);c.setConnectTimeout(30000);c.setReadTimeout(60000);c.setRequestProperty("User-Agent","AURA/0.2.0");if(token!=null)c.setRequestProperty("Authorization","Bearer "+token);int status=c.getResponseCode();if(status<200||status>=300){c.disconnect();throw new IOException("Локальный сервер: HTTP "+status);}return c;
    }
    private static JSONObject json(String url,String token) throws Exception {HttpURLConnection c=open(url,token);try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[32768];int n;while((n=in.read(b))!=-1){if(out.size()+n>16*1024*1024)throw new IOException("Слишком большой ответ каталога");out.write(b,0,n);}return new JSONObject(out.toString("UTF-8"));}finally{c.disconnect();}}
    public static void download(String url,File file,long limit,String token) throws Exception {HttpURLConnection c=open(url,token);try{if(c.getContentLengthLong()>limit)throw new IOException("Файл превышает лимит");try(InputStream in=c.getInputStream();OutputStream out=new BufferedOutputStream(new FileOutputStream(file))){long total=0;byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1){total+=n;if(total>limit)throw new IOException("Файл превышает лимит");out.write(b,0,n);}}}catch(Exception e){file.delete();throw e;}finally{c.disconnect();}}
    public static String lanURL(String value) throws Exception {URI u=new URI(value);String h=u.getHost();boolean local="localhost".equals(h)||"[::1]".equals(h)||"::1".equals(h);if(h!=null&&h.matches("[0-9]+\\.[0-9]+\\.[0-9]+\\.[0-9]+")){String[] parts=h.split("\\.");int[] n=new int[4];boolean valid=true;for(int i=0;i<4;i++){n[i]=Integer.parseInt(parts[i]);valid&=n[i]>=0&&n[i]<=255;}local|=valid&&(n[0]==10||n[0]==127||(n[0]==192&&n[1]==168)||(n[0]==172&&n[1]>=16&&n[1]<=31));}if(!local||!("http".equals(u.getScheme())||"https".equals(u.getScheme()))||u.getUserInfo()!=null||u.getQuery()!=null||u.getFragment()!=null)throw new IOException("Укажите локальный IP-адрес сервера, например http://192.168.1.10:8787");return u.getScheme()+"://"+u.getRawAuthority();}
    public static JSONObject serverLibrary(String url,String token) throws Exception {validateToken(token);return json(lanURL(url)+"/v1/library",token);}
    public static void serverDownload(String url,String token,File dest) throws Exception {validateToken(token);download(lanURL(url)+"/v1/bundle",dest,Library.MAX_PACK,token);}
    private static void validateToken(String token) throws IOException {if(!token.matches("[A-Za-z0-9_]{16,128}"))throw new IOException("Введите ключ доступа сервера");}
}
