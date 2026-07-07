using Microsoft.AspNetCore.Mvc;
using MySql.Data.MySqlClient;
using SmartAttendanceApi.Models;

namespace SmartAttendanceApi.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IConfiguration _configuration;

        public AuthController(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        [HttpPost("login")]
        public IActionResult Login([FromBody] LoginRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.WorkerId) || string.IsNullOrWhiteSpace(request.Password))
            {
                return BadRequest(new { message = "Worker ID and password are required" });
            }

            string connectionString = _configuration.GetConnectionString("DefaultConnection");

            using var connection = new MySqlConnection(connectionString);
            connection.Open();

            string query = @"
                SELECT worker_id, password, face_registered, biometric_enabled
                FROM workers
                WHERE worker_id = @workerId
                LIMIT 1";

            using var command = new MySqlCommand(query, connection);
            command.Parameters.AddWithValue("@workerId", request.WorkerId);

            using var reader = command.ExecuteReader();

            if (!reader.Read())
            {
                return Unauthorized(new { message = "Invalid worker ID or password" });
            }

            string dbPassword = reader["password"].ToString() ?? "";
            if (dbPassword != request.Password)
            {
                return Unauthorized(new { message = "Invalid worker ID or password" });
            }

            var response = new LoginResponse
            {
                WorkerId = reader["worker_id"].ToString() ?? "",
                Face_Registered = Convert.ToBoolean(reader["face_registered"]),
                Biometric_Enabled = Convert.ToBoolean(reader["biometric_enabled"]),
                AccessToken = Guid.NewGuid().ToString(),
                RefreshToken = Guid.NewGuid().ToString()
            };

            return Ok(response);
        }
    }
}