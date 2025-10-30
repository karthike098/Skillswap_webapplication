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
    .when('/reviews', {
      templateUrl: '/partials/reviews.html',
      controller: 'ReviewsController'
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
angular.module('skillSwapApp').controller('HeaderController', ['$scope', '$window', '$rootScope', function($scope, $window, $rootScope) {
  try { $scope.currentUser = JSON.parse($window.localStorage.getItem('user') || 'null'); } catch (e) { $scope.currentUser = null; }
  // listen for login events to update header without full page refresh
  $scope.$on('user:login', function(_, user) {
    $scope.currentUser = user;
  });
  $scope.$on('user:logout', function() {
    $scope.currentUser = null;
  });
  $scope.logout = function() {
    $window.localStorage.removeItem('token');
    $window.localStorage.removeItem('user');
    $scope.currentUser = null;
    // notify other scopes
    try { $rootScope.$broadcast('user:logout'); } catch (e) {}
    window.location.hash = '#!/login';
  };
}]);

angular.module('skillSwapApp').controller('HomeController', ['$scope', '$http', '$rootScope', function($scope, $http, $rootScope) {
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
      $scope.newSkill.owner = $scope.currentUser.id || $scope.currentUser._id;
    }
    $http.post('http://localhost:3001/api/skills', $scope.newSkill).then(function(response) {
      alert('Skill added!');
      $scope.newSkill = {};
      $scope.loadSkills();
      $scope.loadUsers();
      try { $rootScope.$broadcast('profile:updated'); } catch (e) {}
    }).catch(function(err) { alert('Create skill failed: ' + (err.data?.error || err.statusText)); });
  };

  $scope.swapSkill = function(skillId) {
    const requester = $scope.currentUser;
    if (!requester) { alert('Please login to propose a swap'); window.location.hash = '#!/login'; return; }
    $http.post('http://localhost:3001/api/skills/swap', { skillId }, { headers: { Authorization: 'Bearer ' + (localStorage.getItem('token') || '') } }).then(function(response) {
      alert('Swap request sent');
      $scope.loadSkills();
      // refresh profile so wantedSkills list updates
      try { $root.$broadcast('profile:updated'); } catch (e) {}
    }).catch(function(err) { alert('Swap failed: ' + (err.data?.error || err.statusText)); });
  };
}]);

angular.module('skillSwapApp').controller('AuthController', ['$scope', '$http', '$window', '$rootScope', function($scope, $http, $window, $rootScope) {
  $scope.loginModel = {};
  $scope.registerModel = {};

  $scope.login = function() {
    const payload = { email: $scope.loginModel.email, password: $scope.loginModel.password };
    $http.post('http://localhost:3001/api/users/login', payload).then(function(res) {
      $window.localStorage.setItem('token', res.data.token);
      $window.localStorage.setItem('user', JSON.stringify(res.data.user));
      // broadcast login so header and other components update without refresh
      try { $rootScope.$broadcast('user:login', res.data.user); } catch (e) {}
      alert('Logged in as ' + res.data.user.name + ' (' + res.data.user.role + ')');
      window.location.hash = '#!/dashboard';
    }).catch(function(err) { alert('Login failed: ' + (err.data?.error || err.statusText)); });
  };

  $scope.register = function() {
    const payload = { name: $scope.registerModel.name, email: $scope.registerModel.email, password: $scope.registerModel.password };
    $http.post('http://localhost:3001/api/users/register', payload).then(function(res) {
      alert('Registered. Please login.');
      $scope.registerModel = {};
    }).catch(function(err) { alert('Register failed: ' + (err.data?.error || err.statusText)); });
  };
}]);

angular.module('skillSwapApp').controller('DashboardController', ['$scope', '$http', '$window', function($scope, $http, $window) {
  const $root = angular.element(document.body).injector().get('$rootScope');
  $scope.user = JSON.parse($window.localStorage.getItem('user') || 'null');
  $scope.skills = [];
  // $scope.stats = { totalOffers: 0, available: 0 };

  const tokenHeader = function() { const t = $window.localStorage.getItem('token'); return t ? { headers: { Authorization: 'Bearer ' + t } } : {}; };

  function loadProfileFromServer() {
    const headers = tokenHeader();
    if (!headers.headers) return Promise.resolve(null);
    return $http.get('http://localhost:3001/api/profile', headers).then(function(res) {
      $scope.profile = res.data;
      return res.data;
    }).catch(function() { $scope.profile = { name: $scope.user && $scope.user.name, email: $scope.user && $scope.user.email, skills: [], wantedSkills: [] }; return null; });
  }

  if ($scope.user) {
    loadProfileFromServer();
  }

  // respond to profile updates (skill create/accept etc.) and to login/logout
  try {
    $root.$on('profile:updated', function() {
      $scope.user = JSON.parse($window.localStorage.getItem('user') || 'null');
      if ($scope.user) {
        loadProfileFromServer();
      }
    });
    $root.$on('user:login', function(_, user) {
      $scope.user = user;
      // reload profile
      if ($scope.user) {
        loadProfileFromServer();
      }
    });
    $root.$on('user:logout', function() {
      $scope.user = null;
      $scope.profile = null;
      // $scope.stats = { totalOffers: 0, available: 0 };
    });
  } catch (e) {}

  // dashboard no longer displays reviews inline; reviews are available on /reviews route
}]);

// Reviews page controller (for /reviews route and consistent behavior)
angular.module('skillSwapApp').controller('ReviewsController', ['$scope', '$http', '$window', function($scope, $http, $window) {
  $scope.reviews = [];
  $scope.newReview = { rating: 5, text: '' };
  $scope.average = 0;

  $scope.load = function() {
    $http.get('http://localhost:3001/api/reviews').then(function(res) { $scope.reviews = res.data.reviews; $scope.average = res.data.average; }).catch(function() { $scope.reviews = []; });
  };

  $scope.submit = function() {
    if (!$scope.newReview.text) return alert('Please write a review');
    const token = $window.localStorage.getItem('token');
    if (!token) return alert('Please login to submit a review');
    $http.post('http://localhost:3001/api/reviews', { text: $scope.newReview.text, rating: $scope.newReview.rating }, { headers: { Authorization: 'Bearer ' + token } }).then(function() {
      $scope.newReview.text = '';
      $scope.newReview.rating = 5;
      $scope.load();
    }).catch(function(err) { alert('Review submit failed: ' + (err.data?.error || err.statusText)); });
  };

  $scope.load();
}]);

angular.module('skillSwapApp').controller('AdminController', ['$scope', '$http', '$window', function($scope, $http, $window) {
  $scope.users = [];
  $scope.audit = { items: [] };
  $scope.summary = {};
  $scope.newAdmin = { name: '', email: '', password: '' };

  const token = $window.localStorage.getItem('token');
  const headers = token ? { headers: { Authorization: 'Bearer ' + token } } : {};

  // load users
  $http.get('http://localhost:3001/api/users', headers).then(function(res) {
    $scope.users = res.data;
    $scope.summary.totalUsers = res.data.length;
  }).catch(function() { $scope.users = []; });

  // load audit logs (admin-only)
  $http.get('http://localhost:3001/api/admin/audit?limit=10', headers).then(function(res) {
    $scope.audit = res.data;
  }).catch(function() { $scope.audit = { items: [] }; });

  // lightweight summary from audits
  $http.get('http://localhost:3001/api/admin/audit/summary', headers).then(function(res) {
    $scope.summary.activity = res.data.summary;
  }).catch(function() { $scope.summary.activity = []; });

  // pending swaps count
  $http.get('http://localhost:3001/api/skills/swap-requests', headers).then(function(res) {
    $scope.summary.pendingSwaps = res.data.length;
  }).catch(function() { $scope.summary.pendingSwaps = 0; });

  // reviews count
  $http.get('http://localhost:3001/api/reviews').then(function(res) {
    $scope.summary.totalReviews = res.data.reviews.length;
  }).catch(function() { $scope.summary.totalReviews = 0; });

  $scope.createAdmin = function() {
    if (!$scope.newAdmin.email || !$scope.newAdmin.password) return alert('Please enter name, email and password');
    const payload = { name: $scope.newAdmin.name, email: $scope.newAdmin.email, password: $scope.newAdmin.password, role: 'admin' };
    $http.post('http://localhost:3001/api/admin/users', payload, headers).then(function(res) {
      alert('Admin account created');
      $scope.users.push(res.data);
      $scope.newAdmin = { name: '', email: '', password: '' };
    }).catch(function(err) { alert('Create admin failed: ' + (err.data?.error || err.statusText)); });
  };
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
      try { angular.element(document.body).injector().get('$rootScope').$broadcast('profile:updated'); } catch (e) {}
    });
  };

  $scope.swapSkill = function(skillId) {
    const user = JSON.parse(localStorage.getItem('user') || 'null');
    if (!user) { alert('Please login to propose a swap'); window.location.hash = '#!/login'; return; }
    $http.post('http://localhost:3001/api/skills/swap', { skillId }, { headers: { Authorization: 'Bearer ' + (localStorage.getItem('token') || '') } }).then(function(response) {
      alert('Swap initiated!');
      // refresh skills list and profile without full reload
      $scope.loadSkills();
      try { angular.element(document.body).injector().get('$rootScope').$broadcast('profile:updated'); } catch (e) {}
    }).catch(function(err){ alert('Swap failed: ' + (err.data?.error || err.statusText)); });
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