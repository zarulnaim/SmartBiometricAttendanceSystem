namespace SmartAttendanceApi.Models
{
    public class LoginResponse
    {
        public string WorkerId { get; set; } = string.Empty;
        public bool Face_Registered { get; set; }
        public bool Biometric_Enabled { get; set; }
        public string AccessToken { get; set; } = string.Empty;
        public string RefreshToken { get; set; } = string.Empty;
    }
}