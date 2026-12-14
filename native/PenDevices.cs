using Microsoft.Win32;
using System.Runtime.InteropServices;
using System.Text;

namespace Nimbo;
internal static class PenDevices {
 [StructLayout(LayoutKind.Sequential)] struct DeviceInfo { public uint Size; public Guid ClassGuid; public uint DevInst; public UIntPtr Reserved; }
 [DllImport("setupapi.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern IntPtr SetupDiGetClassDevsW(IntPtr classGuid,string enumerator,IntPtr parent,uint flags);
 [DllImport("setupapi.dll",SetLastError=true)] static extern bool SetupDiEnumDeviceInfo(IntPtr set,uint index,ref DeviceInfo info);
 [DllImport("setupapi.dll",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool SetupDiGetDeviceRegistryPropertyW(IntPtr set,ref DeviceInfo info,uint property,out uint type,byte[] buffer,uint size,out uint required);
 [DllImport("setupapi.dll")] static extern bool SetupDiDestroyDeviceInfoList(IntPtr set);
 static string Property(IntPtr set,ref DeviceInfo info,uint property){var bytes=new byte[4096];return SetupDiGetDeviceRegistryPropertyW(set,ref info,property,out _,bytes,(uint)bytes.Length,out var size)?Encoding.Unicode.GetString(bytes,0,(int)Math.Min(size,bytes.Length)).TrimEnd('\0'):"";}
 static string? DriverVersion(){
  foreach(var view in new[]{RegistryView.Registry64,RegistryView.Registry32})try{using var machine=RegistryKey.OpenBaseKey(RegistryHive.LocalMachine,view);using var root=machine.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall");if(root==null)continue;foreach(var name in root.GetSubKeyNames()){using var key=root.OpenSubKey(name);var display=key?.GetValue("DisplayName") as string;if(display?.Contains("Wacom",StringComparison.OrdinalIgnoreCase)==true&&key?.GetValue("DisplayVersion") is string version)return version;}}catch{ }
  return null;
 }
 public static object Detect(){
  var devices=new List<object>();var seen=new HashSet<string>();string? error=null;var set=SetupDiGetClassDevsW(IntPtr.Zero,"USB",IntPtr.Zero,2|4);
  if(set==(IntPtr)(-1))error="Windows no pudo consultar las tabletas conectadas.";
  else try{for(uint i=0;;i++){var info=new DeviceInfo{Size=(uint)Marshal.SizeOf<DeviceInfo>()};if(!SetupDiEnumDeviceInfo(set,i,ref info))break;var hardware=Property(set,ref info,1);if(!hardware.Contains("VID_056A",StringComparison.OrdinalIgnoreCase))continue;var match=System.Text.RegularExpressions.Regex.Match(hardware,@"PID_([0-9A-F]{4})",System.Text.RegularExpressions.RegexOptions.IgnoreCase);var product=match.Success?match.Groups[1].Value.ToUpperInvariant():"";if(!seen.Add(product))continue;var name=Property(set,ref info,12);if(name.Length==0)name=Property(set,ref info,0);devices.Add(new {name=product=="0374"?"Wacom Intuos S":name.Length>0?name:"Tableta Wacom",model=product=="0374"?"CTL-4100":null,usbId="056A:"+product,pressureLevels=product=="0374"?4096:(int?)null});}}catch(Exception ex){error=ex.Message;}finally{_ = SetupDiDestroyDeviceInfoList(set);}
  var version=DriverVersion();return new {devices,driverInstalled=version!=null,driverVersion=version,offlineInstaller=File.Exists(Path.Combine(AppContext.BaseDirectory,"Herramientas","WacomTablet_6.4.14-1.exe")),error};
 }
}
