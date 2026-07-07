namespace SmartAttendanceApi.Models
{
    public class LoginRequest
    {
        public string WorkerId { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }
}