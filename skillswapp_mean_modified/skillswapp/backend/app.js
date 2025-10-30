angular.module('skillSwapApp', ['ngRoute'])
.config(['$routeProvider', '$locationProvider', function($routeProvider, $locationProvider) {
  $routeProvider
    .when('/', {
      templateUrl: '/partials/home.html',
      controller: 'HomeController'
    })
    .when('/skills', {
      templateUrl: '/partials/skills.html',
      controller: 'SkillController'
    })
    .when('/users', {
      templateUrl: '/partials/users.html',
      controller: 'UserController'
    })
    .when('/login', {
      templateUrl: '/partials/login.html',
      controller: 'AuthController'
    })
    .when('/dashboard', {
      templateUrl: '/partials/dashboard.html',
      controller: 'DashboardController'
    })
    .when('/admin', {
      templateUrl: '/partials/admin.html',
      controller: 'AdminController'
    })
    .otherwise({ redirectTo: '/' });
}]);

angular.module('skillSwapApp').controller('HomeController', ['$scope', '$http', function($scope, $http) {
  $scope.skills = [];
  $scope.newUser = {};
  $scope.users = [];
  $scope.newSkill = {};
  $scope.searchQuery = '';
  $scope.currentUser = null;

  try { $scope.currentUser = JSON.parse(localStorage.getItem('user') || 'null'); } catch (e) { $scope.currentUser = null; }

  $scope.loadUsers = function() {
    $http.get('http://localhost:3001/api/users').then(function(response) {
      $scope.users = response.data;
    }).catch(function() { $scope.users = []; });
  };

  $scope.loadSkills = function() {
    const q = $scope.searchQuery ? '?q=' + encodeURIComponent($scope.searchQuery) : '';
    $http.get('http://localhost:3001/api/skills' + q).then(function(response) {
      $scope.skills = response.data.slice(0, 6);
    }).catch(function() { $scope.skills = []; });
  };

  $scope.loadUsers();
  $scope.loadSkills();

  // Poll for updates every 8 seconds
  setInterval($scope.loadSkills, 8000);

  $scope.createUser = function() {
    if ($scope.newUser.wantedSkills) {
      $scope.newUser.wantedSkills = $scope.newUser.wantedSkills.split(',').map(s => s.trim());
    }
    $http.post('http://localhost:3001/api/users', $scope.newUser).then(function(response) {
      alert('User created!');
      $scope.newUser = {};
      $scope.loadUsers();
    });
  };

  $scope.createSkill = function() {
    // if logged in, set owner automatically
    if ($scope.currentUser) {
      $scope.newSkill.owner = $scope.currentUser.id;
    }
    $http.post('http://localhost:3001/api/skills', $scope.newSkill).then(function(response) {
      alert('Skill added!');
      $scope.newSkill = {};
      $scope.loadSkills();
      $scope.loadUsers();
    }).catch(function(err) { alert('Create skill failed: ' + (err.data?.error || err.statusText)); });
  };

  $scope.swapSkill = function(skillId) {
    const requesterId = prompt('Enter your user ID:');
    if (requesterId) {
      $http.post('http://localhost:3001/api/skills/swap', { skillId, requesterId }).then(function(response) {
        alert('Swap request sent');
        $scope.loadSkills();
      }).catch(function(err) { alert('Swap failed: ' + (err.data?.error || err.statusText)); });
    }
  };
}]);

angular.module('skillSwapApp').controller('AuthController', ['$scope', '$http', '$window', function($scope, $http, $window) {
  $scope.credentials = {};

  $scope.login = function() {
    $http.post('http://localhost:3001/api/users/login', $scope.credentials).then(function(res) {
      $window.localStorage.setItem('token', res.data.token);
      $window.localStorage.setItem('user', JSON.stringify(res.data.user));
      alert('Logged in as ' + res.data.user.name);
      window.location.hash = '#!/dashboard';
    }).catch(function(err) { alert('Login failed: ' + (err.data?.error || err.statusText)); });
  };

  $scope.register = function() {
    $http.post('http://localhost:3001/api/users/register', $scope.credentials).then(function(res) {
      alert('Registered. Please login.');
      $scope.credentials = {};
    }).catch(function(err) { alert('Register failed: ' + (err.data?.error || err.statusText)); });
  };
}]);

angular.module('skillSwapApp').controller('DashboardController', ['$scope', '$http', '$window', function($scope, $http, $window) {
  $scope.user = JSON.parse($window.localStorage.getItem('user') || 'null');
  $scope.skills = [];

  const tokenHeader = function() { const t = $window.localStorage.getItem('token'); return t ? { headers: { Authorization: 'Bearer ' + t } } : {}; };
  if ($scope.user) {
    const headers = tokenHeader();
    if (headers.headers) {
      $http.get('http://localhost:3001/api/profile', headers).then(function(res) {
        $scope.profile = res.data;
      });
    }
  }
}]);

angular.module('skillSwapApp').controller('AdminController', ['$scope', '$http', '$window', function($scope, $http, $window) {
  $scope.swapRequests = [];
  const token = $window.localStorage.getItem('token');
  if (token) {
    $http.get('http://localhost:3001/api/skills/swap-requests', { headers: { Authorization: 'Bearer ' + token } }).then(function(res) {
      $scope.swapRequests = res.data;
    }).catch(function() { $scope.swapRequests = []; });
  }
}]);

angular.module('skillSwapApp').controller('SkillController', ['$scope', '$http', function($scope, $http) {
  $scope.skills = [];
  $scope.newSkill = {};
  $scope.users = [];

  $http.get('http://localhost:3001/api/skills').then(function(response) {
    $scope.skills = response.data;
  });

  $http.get('http://localhost:3001/api/users').then(function(response) {
    $scope.users = response.data;
  });

  $scope.createSkill = function() {
    $http.post('http://localhost:3001/api/skills', $scope.newSkill).then(function(response) {
      $scope.skills.push(response.data);
      $scope.newSkill = {};
    });
  };

  $scope.swapSkill = function(skillId) {
    const requesterId = prompt('Enter your user ID:');
    if (requesterId) {
      $http.post('http://localhost:3001/api/skills/swap', { skillId, requesterId }).then(function(response) {
        alert('Swap initiated!');
        location.reload();
      });
    }
  };
}]);

angular.module('skillSwapApp').controller('UserController', ['$scope', '$http', function($scope, $http) {
  $scope.users = [];
  $scope.newUser = {};

  $http.get('http://localhost:3001/api/users').then(function(response) {
    $scope.users = response.data;
  });

  $scope.createUser = function() {
    if ($scope.newUser.wantedSkills) {
      $scope.newUser.wantedSkills = $scope.newUser.wantedSkills.split(',').map(s => s.trim());
    }
    $http.post('http://localhost:3001/api/users', $scope.newUser).then(function(response) {
      $scope.users.push(response.data);
      $scope.newUser = {};
    });
  };
}]);