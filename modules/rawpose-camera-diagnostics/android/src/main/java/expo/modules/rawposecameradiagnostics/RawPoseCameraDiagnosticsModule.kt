package expo.modules.rawposecameradiagnostics

import android.content.Context
import android.graphics.ImageFormat
import android.hardware.camera2.CameraCharacteristics as C
import android.hardware.camera2.CameraManager
import android.hardware.camera2.CameraExtensionCharacteristics
import android.os.Build
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONArray
import org.json.JSONObject

/** Read-only public characteristics. This never opens a camera. */
class RawPoseCameraDiagnosticsModule : Module() {
  private fun diagnosticId(id: String): Any =
    if (id.matches(Regex("[0-9]{1,12}"))) id else JSONObject.NULL

  override fun definition() = ModuleDefinition {
    Name("RawPoseCameraDiagnostics")
    AsyncFunction("logSessionAsync") { snapshot: String ->
      if (snapshot.length <= 8192) Log.i("RawPoseCameraDiagnostic", snapshot)
    }
    AsyncFunction("logCapabilitiesAsync") {
      try {
        val context = appContext.reactContext ?: throw IllegalStateException("No context")
        val manager = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
        Log.i("RawPoseCameraNative", "{\"event\":\"enumeration\",\"status\":\"supported\"}")
        for (id in manager.cameraIdList) {
          val entry = JSONObject().put("id", diagnosticId(id))
          try {
            val c = manager.getCameraCharacteristics(id)
            entry.put("status", "supported")
            entry.put("facing", c.get(C.LENS_FACING) ?: JSONObject.NULL)
            entry.put("hardwareLevel", c.get(C.INFO_SUPPORTED_HARDWARE_LEVEL) ?: JSONObject.NULL)
            entry.put("focalLengthsMm", c.get(C.LENS_INFO_AVAILABLE_FOCAL_LENGTHS)?.let { JSONArray(it.toList()) } ?: JSONObject.NULL)
            entry.put("sensorMm", c.get(C.SENSOR_INFO_PHYSICAL_SIZE)?.let { JSONArray(listOf(it.width, it.height)) } ?: JSONObject.NULL)
            val capabilities = c.get(C.REQUEST_AVAILABLE_CAPABILITIES)
            entry.put("logical", if (Build.VERSION.SDK_INT >= 28 && capabilities != null) capabilities.contains(C.REQUEST_AVAILABLE_CAPABILITIES_LOGICAL_MULTI_CAMERA) else JSONObject.NULL)
            entry.put("physicalIds", if (Build.VERSION.SDK_INT >= 28) JSONArray(c.physicalCameraIds.map { diagnosticId(it) }) else JSONObject.NULL)
            entry.put("zoomRatio", if (Build.VERSION.SDK_INT >= 30) c.get(C.CONTROL_ZOOM_RATIO_RANGE)?.let { JSONArray(listOf(it.lower, it.upper)) } ?: JSONObject.NULL else JSONObject.NULL)
            entry.put("sceneModes", c.get(C.CONTROL_AVAILABLE_SCENE_MODES)?.let { JSONArray(it.toList()) } ?: JSONObject.NULL)
            val sceneModes = c.get(C.CONTROL_AVAILABLE_SCENE_MODES)
            entry.put("sceneHdr", if (sceneModes == null) "unknown" else if (sceneModes.contains(C.CONTROL_SCENE_MODE_HDR)) "supported" else "unsupported")
            val extensionHdr = if (Build.VERSION.SDK_INT >= 31) {
              try {
                if (manager.getCameraExtensionCharacteristics(id).supportedExtensions.contains(CameraExtensionCharacteristics.EXTENSION_HDR)) "supported" else "unsupported"
              } catch (_: Exception) { "unknown" }
            } else "unknown"
            entry.put("extensionHdr", extensionHdr)
            val formats = c.get(C.SCALER_STREAM_CONFIGURATION_MAP)?.outputFormats
            entry.put("jpegR", if (Build.VERSION.SDK_INT >= 34 && formats != null) formats.contains(ImageFormat.JPEG_R) else JSONObject.NULL)
            entry.put("dynamicRangeProfiles", if (Build.VERSION.SDK_INT >= 33) c.get(C.REQUEST_AVAILABLE_DYNAMIC_RANGE_PROFILES)?.supportedProfiles?.let { JSONArray(it.toList()) } ?: JSONObject.NULL else JSONObject.NULL)
          } catch (_: Exception) {
            entry.put("status", "error")
          }
          Log.i("RawPoseCameraNative", entry.toString())
        }
      } catch (_: Exception) {
        Log.w("RawPoseCameraNative", "{\"status\":\"error\"}")
      }
    }
  }
}
