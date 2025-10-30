angular.module('skillSwapApp').service('ApiService', ['$http', function($http) {
  const API_BASE = 'http://localhost:3001';
  
  this.getUsers = function() {
    return $http.get(API_BASE + '/api/users');
  };
  
  this.createUser = function(user) {
    return $http.post(API_BASE + '/api/users', user);
  };
  
  this.getSkills = function() {
    return $http.get(API_BASE + '/api/skills');
  };
  
  this.createSkill = function(skill) {
    return $http.post(API_BASE + '/api/skills', skill);
  };
  
  this.swapSkill = function(skillId, requesterId) {
    return $http.post(API_BASE + '/api/skills/swap', { skillId: skillId, requesterId: requesterId });
  };

  this.login = function(credentials) {
    return $http.post(API_BASE + '/api/users/login', credentials);
  };

  this.register = function(user) {
    return $http.post(API_BASE + '/api/users/register', user);
  };

  this.getSwapRequests = function(token) {
    return $http.get(API_BASE + '/api/skills/swap-requests', { headers: { Authorization: 'Bearer ' + token } });
  };
  
}]);